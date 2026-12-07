const MAX_CART_COOKIE_AGE_SECONDS = 30 * 24 * 60 * 60;

/**
 * Cart-Token is a WooCommerce-signed JWT. Read only its exp claim to keep the
 * browser cookie no longer-lived than the upstream session. Signature and
 * validity are still enforced by WooCommerce, never by this helper.
 */
function getCartTokenMaxAge(token, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (typeof token !== "string") return 0;
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return 0;

  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    const expiresAt = Number(payload?.exp);
    if (!Number.isSafeInteger(expiresAt) || expiresAt <= nowSeconds) return 0;
    return Math.min(expiresAt - nowSeconds, MAX_CART_COOKIE_AGE_SECONDS);
  } catch {
    return 0;
  }
}

module.exports = { getCartTokenMaxAge, MAX_CART_COOKIE_AGE_SECONDS };
