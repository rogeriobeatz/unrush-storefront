const MAX_QUANTITY = 99;
const MAX_KEY_LENGTH = 128;
const MAX_COUPON_LENGTH = 100;
const ADDRESS_FIELDS = [
  "first_name", "last_name", "company", "address_1", "address_2",
  "city", "state", "postcode", "country", "email", "phone",
];

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function cleanString(value, maxLength = 256) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

function cleanAddress(value) {
  if (!isRecord(value)) return null;
  const output = {};
  for (const field of ADDRESS_FIELDS) {
    if (value[field] === undefined) continue;
    const clean = cleanString(value[field], field === "address_1" || field === "address_2" ? 200 : 120);
    if (clean) output[field] = clean;
  }
  for (const field of ["unrush/document", "unrush/address-number", "unrush/neighborhood"]) {
    if (value[field] !== undefined) {
      const clean = cleanString(value[field], field === "unrush/document" ? 24 : 100);
      if (clean) output[field] = clean;
    }
  }
  return output;
}

/**
 * Validate and translate storefront actions to WooCommerce Store API contracts.
 * Prices, totals and variation IDs are never accepted as client-authoritative data.
 */
function buildCartAction(input) {
  if (!isRecord(input)) return { error: "invalid_payload" };

  if (input.action === "add") {
    const productId = Number(input.productId);
    const quantity = Number(input.quantity ?? 1);
    if (!Number.isSafeInteger(productId) || productId <= 0) return { error: "invalid_product" };
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      return { error: "invalid_quantity" };
    }

    const body = { id: productId, quantity };
    if (input.variation !== undefined) {
      if (!Array.isArray(input.variation) || input.variation.length < 1 || input.variation.length > 10) {
        return { error: "invalid_variation" };
      }
      const variation = [];
      for (const attribute of input.variation) {
        if (!isRecord(attribute)) return { error: "invalid_variation" };
        const name = cleanString(attribute.attribute, 100);
        const value = cleanString(attribute.value, 100);
        if (!name || !value) return { error: "invalid_variation" };
        variation.push({ attribute: name, value });
      }
      body.variation = variation;
    }
    return { path: "/cart/add-item", body };
  }

  if (input.action === "update") {
    const key = cleanString(input.key, MAX_KEY_LENGTH);
    const quantity = Number(input.quantity);
    if (!key) return { error: "invalid_cart_item" };
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      return { error: "invalid_quantity" };
    }
    return { path: "/cart/update-item", body: { key, quantity } };
  }

  if (input.action === "remove") {
    const key = cleanString(input.key, MAX_KEY_LENGTH);
    return key ? { path: "/cart/remove-item", body: { key } } : { error: "invalid_cart_item" };
  }

  if (input.action === "apply_coupon") {
    const code = cleanString(input.code, MAX_COUPON_LENGTH);
    return code ? { path: "/cart/apply-coupon", body: { code } } : { error: "invalid_coupon" };
  }

  if (input.action === "remove_coupon") {
    const code = cleanString(input.code, MAX_COUPON_LENGTH);
    return code ? { path: "/cart/remove-coupon", body: { code } } : { error: "invalid_coupon" };
  }

  if (input.action === "update_customer") {
    const billing = cleanAddress(input.billing_address);
    const shipping = cleanAddress(input.shipping_address);
    if (!billing || !shipping) return { error: "invalid_address" };
    if (!billing.first_name || !billing.last_name || !billing.email || !billing.phone || !billing.address_1 || !billing.city || !billing.state || !billing.postcode || !billing.country) {
      return { error: "incomplete_billing_address" };
    }
    if (!shipping.first_name || !shipping.last_name || !shipping.address_1 || !shipping.city || !shipping.state || !shipping.postcode || !shipping.country) {
      return { error: "incomplete_shipping_address" };
    }
    if (billing.country !== "BR" || shipping.country !== "BR") return { error: "unsupported_country" };
    if (!/^[0-9]{5}-?[0-9]{3}$/.test(billing.postcode) || !/^[0-9]{5}-?[0-9]{3}$/.test(shipping.postcode)) {
      return { error: "invalid_postcode" };
    }
    return { path: "/cart/update-customer", body: { billing_address: billing, shipping_address: shipping } };
  }

  if (input.action === "select_shipping_rate") {
    const packageId = Number(input.package_id);
    const rateId = cleanString(input.rate_id, MAX_KEY_LENGTH);
    if (!Number.isSafeInteger(packageId) || packageId < 0 || !rateId) return { error: "invalid_shipping_rate" };
    return { path: "/cart/select-shipping-rate", body: { package_id: packageId, rate_id: rateId } };
  }

  return { error: "unsupported_action" };
}

/** Return only fields required by the storefront; customer addresses stay server-side. */
function sanitizeCart(cart) {
  if (!isRecord(cart)) return null;
  const items = Array.isArray(cart.items) ? cart.items.map((item) => ({
    key: item.key,
    id: item.id,
    type: item.type,
    quantity: item.quantity,
    quantity_limits: item.quantity_limits,
    name: item.name,
    permalink: item.permalink,
    images: item.images,
    variation: item.variation,
    prices: item.prices,
    totals: item.totals,
  })) : [];

  return {
    items,
    coupons: Array.isArray(cart.coupons) ? cart.coupons : [],
    fees: Array.isArray(cart.fees) ? cart.fees : [],
    totals: cart.totals ?? null,
    items_count: Number(cart.items_count ?? items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)),
    items_weight: Number(cart.items_weight ?? 0),
    needs_payment: Boolean(cart.needs_payment),
    needs_shipping: Boolean(cart.needs_shipping),
    has_calculated_shipping: Boolean(cart.has_calculated_shipping),
    shipping_rates: Array.isArray(cart.shipping_rates) ? cart.shipping_rates : [],
    payment_methods: Array.isArray(cart.payment_methods) ? cart.payment_methods : [],
  };
}

module.exports = { buildCartAction, sanitizeCart, MAX_QUANTITY };
