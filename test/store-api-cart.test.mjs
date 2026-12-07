import test from "node:test";
import assert from "node:assert/strict";
import cartApi from "../lib/store-api-cart.js";

const { buildCartAction, sanitizeCart, MAX_QUANTITY } = cartApi;

test("add action builds a Store API parent product payload with selected attributes", () => {
  assert.deepEqual(buildCartAction({
    action: "add",
    productId: 2558,
    quantity: 1,
    variation: [{ attribute: "pa_tamanho", value: "p" }],
  }), {
    path: "/cart/add-item",
    body: { id: 2558, quantity: 1, variation: [{ attribute: "pa_tamanho", value: "p" }] },
  });
});

test("custom product-level attributes are preserved exactly", () => {
  assert.deepEqual(buildCartAction({
    action: "add",
    productId: 2480,
    quantity: 2,
    variation: [{ attribute: "Tamanho", value: "P" }],
  }), {
    path: "/cart/add-item",
    body: { id: 2480, quantity: 2, variation: [{ attribute: "Tamanho", value: "P" }] },
  });
});

test("cart mutation actions are restricted and validated", () => {
  assert.deepEqual(buildCartAction({ action: "update", key: "abc", quantity: 3 }), {
    path: "/cart/update-item", body: { key: "abc", quantity: 3 },
  });
  assert.deepEqual(buildCartAction({ action: "remove", key: "abc" }), {
    path: "/cart/remove-item", body: { key: "abc" },
  });
  assert.deepEqual(buildCartAction({ action: "apply_coupon", code: "TESTE10" }), {
    path: "/cart/apply-coupon", body: { code: "TESTE10" },
  });
  assert.deepEqual(buildCartAction({ action: "remove_coupon", code: "TESTE10" }), {
    path: "/cart/remove-coupon", body: { code: "TESTE10" },
  });
  assert.equal(buildCartAction({ action: "nuke" }).error, "unsupported_action");
});

test("invalid product, variation, key and quantities are rejected before proxying", () => {
  assert.equal(buildCartAction({ action: "add", productId: -1 }).error, "invalid_product");
  assert.equal(buildCartAction({ action: "add", productId: 1, quantity: 0 }).error, "invalid_quantity");
  assert.equal(buildCartAction({ action: "add", productId: 1, quantity: MAX_QUANTITY + 1 }).error, "invalid_quantity");
  assert.equal(buildCartAction({ action: "add", productId: 1, variation: [] }).error, "invalid_variation");
  assert.equal(buildCartAction({ action: "remove", key: "" }).error, "invalid_cart_item");
});

test("cart response excludes customer addresses while retaining totals and item data", () => {
  const safe = sanitizeCart({
    items: [{ key: "k", id: 2558, quantity: 1, name: "NSX" }],
    billing_address: { email: "private@example.test" },
    shipping_address: { address_1: "private address" },
    totals: { total_price: "7990", currency_code: "BRL" },
    items_count: 1,
  });
  assert.equal(safe.items[0].name, "NSX");
  assert.equal(safe.totals.total_price, "7990");
  assert.equal("billing_address" in safe, false);
  assert.equal("shipping_address" in safe, false);
});

test("customer address action preserves registered Brazilian additional fields", () => {
  const address = {
    first_name: "Joao", last_name: "Silva", email: "joao@example.com", phone: "41999999999",
    address_1: "Rua das Flores", city: "Curitiba", state: "PR", postcode: "80000-000", country: "BR",
    "unrush/document": "52998224725", "unrush/address-number": "100", "unrush/neighborhood": "Centro",
  };
  const result = buildCartAction({
    action: "update_customer",
    billing_address: address,
    shipping_address: address,
  });
  assert.equal(result.path, "/cart/update-customer");
  assert.equal(result.body.billing_address["unrush/document"], "52998224725");
  assert.equal(result.body.shipping_address["unrush/address-number"], "100");
  assert.equal(result.body.billing_address["unrush/neighborhood"], "Centro");
});

test("shipping rate selection uses a validated package and rate ID", () => {
  assert.deepEqual(buildCartAction({ action: "select_shipping_rate", package_id: 0, rate_id: "melhor-envio:pac" }), {
    path: "/cart/select-shipping-rate", body: { package_id: 0, rate_id: "melhor-envio:pac" },
  });
  assert.equal(buildCartAction({ action: "select_shipping_rate", package_id: -1, rate_id: "x" }).error, "invalid_shipping_rate");
});
