const SIZE_ORDER = ["PP", "P", "M", "G", "GG", "G1", "G2", "G3"];

/**
 * @typedef {{id: number, attributes: {name: string, value: string}[]}} WooVariation
 * @typedef {{name: string, taxonomy: string | null}} SizeAttribute
 * @typedef {{id: number, type: string, is_purchasable: boolean}} PurchasableProduct
 */

/**
 * @param {WooVariation[]} variations
 * @param {SizeAttribute | undefined} sizeAttribute
 * @returns {{id: number, value: string, rawValue: string}[]}
 */
function getAvailableSizes(variations, sizeAttribute) {
  const expectedName = (sizeAttribute?.name || "Tamanho").trim().toLocaleLowerCase("pt-BR");
  return (variations || [])
    .map((variation) => {
      const rawValue =
        variation.attributes?.find(
          (attribute) => attribute.name.trim().toLocaleLowerCase("pt-BR") === expectedName,
        )?.value ||
        variation.attributes?.[0]?.value ||
        "";
      const value = rawValue.trim().toLocaleUpperCase("pt-BR");
      return { id: variation.id, value, rawValue: rawValue.trim() };
    })
    .filter((option) => option.value)
    .sort((a, b) => {
      const ai = SIZE_ORDER.indexOf(a.value);
      const bi = SIZE_ORDER.indexOf(b.value);
      return (
        (ai < 0 ? SIZE_ORDER.length : ai) - (bi < 0 ? SIZE_ORDER.length : bi) ||
        a.value.localeCompare(b.value, "pt-BR")
      );
    });
}

/** @param {PurchasableProduct} product
 * @param {{id: number, value: string, rawValue: string}[]} availableSizes
 */
function isPurchaseBlocked(product, availableSizes) {
  return !product.is_purchasable || (product.type === "variable" && availableSizes.length === 0);
}

/**
 * @param {{productId: number, variation?: {id: number, value: string, rawValue: string}, sizeAttribute?: SizeAttribute}} args
 * @param {string} [cartUrl]
 */
function buildWooCartUrl({ productId, variation, sizeAttribute }, cartUrl = "https://wp.unrush.com.br/cart/") {
  const url = new URL(cartUrl);
  url.searchParams.set("add-to-cart", String(productId));
  url.searchParams.set("variation_id", String(variation?.id || ""));
  url.searchParams.set("quantity", "1");
  if (sizeAttribute) {
    const attributeKey =
      sizeAttribute.taxonomy ||
      sizeAttribute.name.trim().toLocaleLowerCase("pt-BR").replace(/\s+/g, "-");
    const attributeValue = sizeAttribute.taxonomy
      ? variation?.rawValue.toLocaleLowerCase("pt-BR")
      : variation?.rawValue;
    url.searchParams.set("attribute_" + attributeKey, attributeValue || "");
  }
  return url.toString();
}

module.exports = { getAvailableSizes, isPurchaseBlocked, buildWooCartUrl };
