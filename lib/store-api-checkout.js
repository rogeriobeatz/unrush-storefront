const PAYMENT_METHOD_CHECKOUT_PRO = "woo-mercado-pago-basic";
const ADDRESS_FIELDS = [
  "first_name", "last_name", "company", "address_1", "address_2",
  "city", "state", "postcode", "country", "email", "phone",
];

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function clean(value, limit = 200) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

function cleanAddress(value) {
  if (!isRecord(value)) return null;
  const result = {};
  for (const field of ADDRESS_FIELDS) {
    if (value[field] === undefined) continue;
    result[field] = clean(value[field], field.startsWith("address_") ? 200 : 120);
  }
  for (const field of ["unrush/address-number", "unrush/neighborhood"]) {
    if (value[field] !== undefined) {
      result[field] = clean(value[field], field === "unrush/document" ? 24 : 100);
    }
  }
  return result;
}

function isValidCpfCnpj(value) {
  const document = clean(value, 24).toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (/^[0-9]{11}$/.test(document)) {
    if (/^(\d)\1{10}$/.test(document)) return false;
    const digits = [...document].map(Number);
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += digits[i] * (10 - i);
    let first = (sum * 10) % 11;
    if (first === 10) first = 0;
    if (first !== digits[9]) return false;
    sum = 0;
    for (let i = 0; i < 10; i++) sum += digits[i] * (11 - i);
    let second = (sum * 10) % 11;
    if (second === 10) second = 0;
    return second === digits[10];
  }
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(document)) return false;
  const valueOf = (character) => character.charCodeAt(0) - 48;
  const calculate = (base, weights) => {
    const sum = [...base].reduce((total, character, index) => total + valueOf(character) * weights[index], 0);
    const remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  };
  const first = calculate(document.slice(0, 12), [5,4,3,2,9,8,7,6,5,4,3,2]);
  if (first !== Number(document[12])) return false;
  const second = calculate(document.slice(0, 12) + String(first), [6,5,4,3,2,9,8,7,6,5,4,3,2]);
  return second === Number(document[13]);
}

function validateAddress(address, requireEmail) {
  if (!address) return false;
  const required = ["first_name", "last_name", "address_1", "city", "state", "postcode", "country"];
  if (requireEmail) required.push("email", "phone");
  if (required.some((field) => !address[field])) return false;
  if (address.country !== "BR") return false;
  if (!/^[0-9]{5}-?[0-9]{3}$/.test(address.postcode)) return false;
  if (requireEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)) return false;
  return true;
}

function buildCheckoutPayload(input, availablePaymentMethods) {
  if (!isRecord(input)) return { error: "invalid_payload" };
  const billing = cleanAddress(input.billing_address);
  const shipping = cleanAddress(input.shipping_address);
  if (!validateAddress(billing, true)) return { error: "invalid_billing_address" };
  if (!validateAddress(shipping, false)) return { error: "invalid_shipping_address" };
  const additionalFields = isRecord(input.additional_fields) ? input.additional_fields : {};
  const document = clean(additionalFields["unrush/document"], 24).toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (!isValidCpfCnpj(document)) return { error: "invalid_billing_document" };

  const paymentMethod = clean(input.payment_method, 100);
  if (paymentMethod !== PAYMENT_METHOD_CHECKOUT_PRO) return { error: "unsupported_payment_method" };
  if (!Array.isArray(availablePaymentMethods) || !availablePaymentMethods.includes(paymentMethod)) {
    return { error: "payment_method_unavailable" };
  }

  const expectedTotal = String(input.expected_total ?? "");
  if (!/^[0-9]+$/.test(expectedTotal)) return { error: "invalid_expected_total" };

  const body = {
    billing_address: billing,
    shipping_address: shipping,
    payment_method: paymentMethod,
    expected_total: expectedTotal,
    customer_note: clean(input.customer_note, 500),
    additional_fields: { "unrush/document": document },
  };

  if (input.extensions !== undefined) {
    if (!isRecord(input.extensions)) return { error: "invalid_extensions" };
    const allowed = {
      woo_better_phone: ["billing_phone", "shipping_phone"],
      woo_better_cellphone: ["billing_cellphone", "shipping_cellphone"],
      woo_better_phone_country: ["billing_phone_country_code", "shipping_phone_country_code"],
    };
    const extensions = {};
    for (const [namespace, keys] of Object.entries(allowed)) {
      const source = input.extensions[namespace];
      if (source === undefined) continue;
      if (!isRecord(source)) return { error: "invalid_extensions" };
      const target = {};
      for (const key of keys) {
        if (source[key] === undefined) continue;
        target[key] = clean(source[key], 30);
      }
      if (Object.keys(target).length > 0) extensions[namespace] = target;
    }
    body.extensions = extensions;
  }

  if (Array.isArray(input.payment_data) && input.payment_data.length > 0) {
    if (input.payment_data.length > 30) return { error: "invalid_payment_data" };
    const paymentData = [];
    for (const row of input.payment_data) {
      if (!isRecord(row) || !/^[a-zA-Z0-9_.-]{1,100}$/.test(clean(row.key, 100))) {
        return { error: "invalid_payment_data" };
      }
      if (!(typeof row.value === "string" || typeof row.value === "boolean")) {
        return { error: "invalid_payment_data" };
      }
      paymentData.push({ key: clean(row.key, 100), value: typeof row.value === "string" ? clean(row.value, 1000) : row.value });
    }
    body.payment_data = paymentData;
  }
  return { body };
}

function isAllowedPaymentRedirectUrl(value) {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return false;
    const hostname = url.hostname.toLowerCase();
    return hostname === "mercadopago.com.br"
      || hostname.endsWith(".mercadopago.com.br")
      || hostname === "mercadopago.com"
      || hostname.endsWith(".mercadopago.com");
  } catch {
    return false;
  }
}

function sanitizeCheckout(value) {
  if (!isRecord(value)) return null;
  const paymentResult = isRecord(value.payment_result) ? value.payment_result : {};
  return {
    order_id: Number(value.order_id || 0),
    order_number: clean(value.order_number, 40),
    status: clean(value.status, 50),
    customer_note: clean(value.customer_note, 500),
    billing_address: cleanAddress(value.billing_address),
    shipping_address: cleanAddress(value.shipping_address),
    payment_method: clean(value.payment_method, 100),
    additional_fields: isRecord(value.additional_fields) && value.additional_fields["unrush/document"]
      ? { "unrush/document": clean(value.additional_fields["unrush/document"], 24) }
      : {},
    payment_result: {
      payment_status: clean(paymentResult.payment_status, 50),
      redirect_url: isAllowedPaymentRedirectUrl(paymentResult.redirect_url) ? clean(paymentResult.redirect_url, 2048) : "",
    },
  };
}

module.exports = {
  PAYMENT_METHOD_CHECKOUT_PRO,
  isValidCpfCnpj,
  buildCheckoutPayload,
  sanitizeCheckout,\n  isAllowedPaymentRedirectUrl,
};
