import test from "node:test";
import assert from "node:assert/strict";
import cartToken from "../lib/cart-token.js";

const { getCartTokenMaxAge, MAX_CART_COOKIE_AGE_SECONDS } = cartToken;

function fakeToken(exp) {
  const payload = Buffer.from(JSON.stringify({ exp })).toString("base64url");
  return "header." + payload + ".signature";
}

test("cookie max-age follows the WooCommerce token expiration", () => {
  const now = 1_800_000_000;
  assert.equal(getCartTokenMaxAge(fakeToken(now + 48 * 60 * 60), now), 48 * 60 * 60);
});

test("cookie max-age never exceeds the configured safety ceiling", () => {
  const now = 1_800_000_000;
  assert.equal(getCartTokenMaxAge(fakeToken(now + 90 * 24 * 60 * 60), now), MAX_CART_COOKIE_AGE_SECONDS);
});

test("expired or malformed tokens clear the browser cookie", () => {
  const now = 1_800_000_000;
  assert.equal(getCartTokenMaxAge(fakeToken(now - 1), now), 0);
  assert.equal(getCartTokenMaxAge("not-a-jwt", now), 0);
  assert.equal(getCartTokenMaxAge("header.!.signature", now), 0);
  assert.equal(getCartTokenMaxAge(null, now), 0);
});
