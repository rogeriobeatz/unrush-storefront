import test from "node:test";
import assert from "node:assert/strict";
import checkout from "../lib/store-api-checkout.js";

const { PAYMENT_METHOD_CHECKOUT_PRO, buildCheckoutPayload, sanitizeCheckout } = checkout;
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
};

test("checkout payload requires Brazilian addresses and the enabled Checkout Pro gateway", () => {
  const result = buildCheckoutPayload({
    billing_address: address,
    shipping_address: address,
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
    payment_method: PAYMENT_METHOD_CHECKOUT_PRO, expected_total: "7990",
  }, []).error, "payment_method_unavailable");
  assert.equal(buildCheckoutPayload({
    billing_address: address, shipping_address: address,
    payment_method: "direct_card", expected_total: "7990",
  }, [PAYMENT_METHOD_CHECKOUT_PRO]).error, "unsupported_payment_method");
});

test("checkout validates addresses, CEP and expected total", () => {
  assert.equal(buildCheckoutPayload({
    billing_address: { ...address, email: "bad-email" }, shipping_address: address,
    payment_method: PAYMENT_METHOD_CHECKOUT_PRO, expected_total: "7990",
  }, [PAYMENT_METHOD_CHECKOUT_PRO]).error, "invalid_billing_address");
  assert.equal(buildCheckoutPayload({
    billing_address: address, shipping_address: { ...address, postcode: "abc" },
    payment_method: PAYMENT_METHOD_CHECKOUT_PRO, expected_total: "7990",
  }, [PAYMENT_METHOD_CHECKOUT_PRO]).error, "invalid_shipping_address");
  assert.equal(buildCheckoutPayload({
    billing_address: address, shipping_address: address,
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
