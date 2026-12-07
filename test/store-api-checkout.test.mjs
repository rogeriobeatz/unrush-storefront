import test from "node:test";
import assert from "node:assert/strict";
import checkout from "../lib/store-api-checkout.js";

const { PAYMENT_METHOD_CHECKOUT_PRO, isValidCpfCnpj, buildCheckoutPayload, sanitizeCheckout } = checkout;
const address = {
  first_name: "Joao",
  last_name: "Silva",
  address_1: "Rua das Flores, 100",
  address_2: "Casa 2",
  city: "Curitiba",
  state: "PR",
  postcode: "80000-000",
  country: "BR",
  email: "joao@example.com",
  phone: "41999999999",
  "unrush/address-number": "100",
  "unrush/neighborhood": "Centro",
};
const additionalFields = { "unrush/document": "52998224725" };

test("checkout payload requires Brazilian addresses and the enabled Checkout Pro gateway", () => {
  const result = buildCheckoutPayload({
    billing_address: address,
    shipping_address: address,
    additional_fields: additionalFields,
    payment_method: PAYMENT_METHOD_CHECKOUT_PRO,
    expected_total: "7990",
  }, [PAYMENT_METHOD_CHECKOUT_PRO]);
  assert.equal(result.body.payment_method, PAYMENT_METHOD_CHECKOUT_PRO);
  assert.equal(result.body.expected_total, "7990");
  assert.equal(result.body.billing_address.postcode, "80000-000");
});

test("checkout refuses unavailable gateways and unexpected payment methods", () => {
  assert.equal(buildCheckoutPayload({
    billing_address: address, shipping_address: address,
    additional_fields: additionalFields,
    payment_method: PAYMENT_METHOD_CHECKOUT_PRO, expected_total: "7990",
  }, []).error, "payment_method_unavailable");
  assert.equal(buildCheckoutPayload({
    billing_address: address, shipping_address: address,
    additional_fields: additionalFields,
    payment_method: "direct_card", expected_total: "7990",
  }, [PAYMENT_METHOD_CHECKOUT_PRO]).error, "unsupported_payment_method");
});

test("checkout validates addresses, CEP and expected total", () => {
  assert.equal(buildCheckoutPayload({
    billing_address: { ...address, email: "bad-email" }, shipping_address: address,
    additional_fields: additionalFields,
    payment_method: PAYMENT_METHOD_CHECKOUT_PRO, expected_total: "7990",
  }, [PAYMENT_METHOD_CHECKOUT_PRO]).error, "invalid_billing_address");
  assert.equal(buildCheckoutPayload({
    billing_address: address, shipping_address: { ...address, postcode: "abc" },
    additional_fields: additionalFields,
    payment_method: PAYMENT_METHOD_CHECKOUT_PRO, expected_total: "7990",
  }, [PAYMENT_METHOD_CHECKOUT_PRO]).error, "invalid_shipping_address");
  assert.equal(buildCheckoutPayload({
    billing_address: address, shipping_address: address,
    additional_fields: additionalFields,
    payment_method: PAYMENT_METHOD_CHECKOUT_PRO, expected_total: "79.90",
  }, [PAYMENT_METHOD_CHECKOUT_PRO]).error, "invalid_expected_total");
});

test("checkout response does not expose WooCommerce order keys or customer IDs", () => {
  const safe = sanitizeCheckout({
    order_id: 19,
    order_key: "secret-key",
    customer_id: 42,
    status: "checkout-draft",
    billing_address: address,
    shipping_address: address,
    payment_result: { payment_status: "success", redirect_url: "https://mercadopago.com/checkout", payment_details: ["sensitive"] },
  });
  assert.equal(safe.order_id, 19);
  assert.equal(safe.payment_result.redirect_url, "https://mercadopago.com/checkout");
  assert.equal("order_key" in safe, false);
  assert.equal("customer_id" in safe, false);
  assert.equal("payment_details" in safe.payment_result, false);
});

test("checkout preserves registered Brazilian address fields", () => {
  const extended = {
    ...address,
    "unrush/address-number": "100",
    "unrush/neighborhood": "Centro",
  };
  const result = buildCheckoutPayload({
    billing_address: extended,
    shipping_address: extended,
    additional_fields: additionalFields,
    payment_method: PAYMENT_METHOD_CHECKOUT_PRO,
    expected_total: "7990",
    extensions: {
      woo_better_phone: { billing_phone: "41999999999", shipping_phone: "41999999999" },
      woo_better_cellphone: { billing_cellphone: "41999999999", shipping_cellphone: "41999999999" },
      woo_better_phone_country: { billing_phone_country_code: "+55", shipping_phone_country_code: "+55" },
    },
  }, [PAYMENT_METHOD_CHECKOUT_PRO]);
  assert.equal(result.body.additional_fields["unrush/document"], "52998224725");
  assert.equal(result.body.shipping_address["unrush/address-number"], "100");
  assert.equal(result.body.extensions.woo_better_phone.billing_phone, "41999999999");
  assert.equal(result.body.extensions.woo_better_phone_country.billing_phone_country_code, "+55");
});

test("checkout ignores extension namespaces that are not explicitly supported", () => {
  const result = buildCheckoutPayload({
    billing_address: address,
    shipping_address: address,
    additional_fields: additionalFields,
    payment_method: PAYMENT_METHOD_CHECKOUT_PRO,
    expected_total: "7990",
    extensions: {
      attacker_namespace: { password: "secret" },
      woo_better_phone: { billing_phone: "41999999999", admin_key: "nope" },
    },
  }, [PAYMENT_METHOD_CHECKOUT_PRO]);
  assert.deepEqual(Object.keys(result.body.extensions), ["woo_better_phone"]);
  assert.deepEqual(result.body.extensions.woo_better_phone, { billing_phone: "41999999999" });
});

test("CPF and alphanumeric CNPJ use their check digits", () => {
  assert.equal(isValidCpfCnpj("529.982.247-25"), true);
  assert.equal(isValidCpfCnpj("12.ABC.345/01DE-35"), true);
  assert.equal(isValidCpfCnpj("111.111.111-11"), false);
  assert.equal(isValidCpfCnpj("12.ABC.345/01DE-36"), false);
});

test("checkout rejects invalid or mismatched CPF/CNPJ values", () => {
  assert.equal(buildCheckoutPayload({
    billing_address: address, shipping_address: address,
    additional_fields: { "unrush/document": "11111111111" },
    payment_method: PAYMENT_METHOD_CHECKOUT_PRO, expected_total: "7990",
  }, [PAYMENT_METHOD_CHECKOUT_PRO]).error, "invalid_billing_document");
});


test("payment redirect accepts only HTTPS Mercado Pago destinations", () => {
  const safe = (url) => sanitizeCheckout({
    payment_result: { redirect_url: url },
  }).payment_result.redirect_url;
  assert.equal(safe("https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=abc"), "https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=abc");
  assert.equal(safe("https://sandbox.mercadopago.com.br/checkout/v1/redirect"), "https://sandbox.mercadopago.com.br/checkout/v1/redirect");
  assert.equal(safe("https://mercadopago.com/checkout"), "https://mercadopago.com/checkout");
  assert.equal(safe("http://www.mercadopago.com.br/checkout"), "");
  assert.equal(safe("https://mercadopago.com.br.attacker.example/checkout"), "");
  assert.equal(safe("https://attacker.example/?next=mercadopago.com.br"), "");
  assert.equal(safe("https://user:pass@mercadopago.com.br/checkout"), "");
  assert.equal(safe("https://mercadopago.com.br:8443/checkout"), "");
});
