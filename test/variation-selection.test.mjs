import test from "node:test";
import assert from "node:assert/strict";
import variationSelection from "../lib/variation-selection.js";

const {
  getAvailableSizes,
  isPurchaseBlocked,
  buildWooCartUrl,
} = variationSelection;

test("global pa_tamanho maps the selected term to a WooCommerce cart URL", () => {
  const attribute = { name: "Tamanho", taxonomy: "pa_tamanho" };
  const sizes = getAvailableSizes(
    [
      { id: 2564, attributes: [{ name: "Tamanho", value: "P" }] },
      { id: 2563, attributes: [{ name: "Tamanho", value: "M" }] },
    ],
    attribute,
  );
  assert.deepEqual(sizes.map((size) => size.id), [2564, 2563]);
  const url = new URL(buildWooCartUrl({ productId: 2558, variation: sizes[0], sizeAttribute: attribute }));
  assert.equal(url.searchParams.get("add-to-cart"), "2558");
  assert.equal(url.searchParams.get("variation_id"), "2564");
  assert.equal(url.searchParams.get("attribute_pa_tamanho"), "p");
  assert.equal(url.searchParams.get("quantity"), "1");
});

test("custom product-level Tamanho attribute preserves the variation value", () => {
  const attribute = { name: "Tamanho", taxonomy: null };
  const sizes = getAvailableSizes(
    [{ id: 2524, attributes: [{ name: "Tamanho", value: "P" }] }],
    attribute,
  );
  const url = new URL(buildWooCartUrl({ productId: 2480, variation: sizes[0], sizeAttribute: attribute }));
  assert.equal(url.searchParams.get("add-to-cart"), "2480");
  assert.equal(url.searchParams.get("variation_id"), "2524");
  assert.equal(url.searchParams.get("attribute_tamanho"), "P");
});

test("sizes are normalized and sorted in the storefront order", () => {
  const sizes = getAvailableSizes(
    [
      { id: 5, attributes: [{ name: "Tamanho", value: "gg" }] },
      { id: 3, attributes: [{ name: "Tamanho", value: "M" }] },
      { id: 1, attributes: [{ name: "Tamanho", value: " p " }] },
      { id: 2, attributes: [{ name: "Tamanho", value: "P" }] },
      { id: 4, attributes: [{ name: "Tamanho", value: "G1" }] },
    ],
    { name: "Tamanho", taxonomy: null },
  );
  assert.deepEqual(sizes.map((size) => size.value), ["P", "P", "M", "GG", "G1"]);
});

test("a variable product with no valid variation is blocked; stock does not participate", () => {
  const product = { id: 999, type: "variable", is_purchasable: true };
  assert.equal(isPurchaseBlocked(product, []), true);
  assert.equal(isPurchaseBlocked(product, [{ id: 1, value: "P", rawValue: "P" }]), false);
});

test("simple purchasable products remain eligible without a variation", () => {
  assert.equal(isPurchaseBlocked({ id: 1, type: "simple", is_purchasable: true }, []), false);
});
