import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getCartTokenMaxAge } from "@/lib/cart-token";
import { buildCheckoutPayload, sanitizeCheckout } from "@/lib/store-api-checkout";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const CART_COOKIE = "unrush_cart_token";

function requiredCheckoutMode() {
  return process.env.VERCEL_ENV === "production" ? "live" : "sandbox";
}

function checkoutIsEnabled() {
  return process.env.WC_CHECKOUT_MODE === requiredCheckoutMode();
}

function storeApiBase() {
  const configured = process.env.WC_URL || process.env.NEXT_PUBLIC_WC_URL;
  if (!configured) throw new Error("WooCommerce Store API URL is not configured.");
  const base = configured.replace(/\/$/, "");
  return base.endsWith("/wp-json/wc/store/v1") ? base : base + "/wp-json/wc/store/v1";
}

function originIsAllowed(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) return false;
  return request.headers.get("sec-fetch-site") !== "cross-site";
}

function jsonError(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json({ error: code, message, ...(details ? { details } : {}) }, {
    status,
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}

async function wooRequest(path: string, method: "GET" | "POST", body?: unknown, tokenOverride?: string | null) {
  const cookieToken = (await cookies()).get(CART_COOKIE)?.value;
  const token = tokenOverride ?? cookieToken;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) headers["Cart-Token"] = token;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(storeApiBase() + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
  });
  const raw = await response.text();
  let payload: unknown = null;
  try { payload = raw ? JSON.parse(raw) : null; } catch { payload = null; }
  return { response, payload, token: response.headers.get("Cart-Token") };
}

function applyToken(response: NextResponse, token: string | null) {
  if (token) {
    const maxAge = getCartTokenMaxAge(token);
    response.cookies.set(CART_COOKIE, maxAge > 0 ? token : "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge,
    });
  }
  return response;
}

function upstreamMessage(payload: unknown, fallback: string) {
  if (payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string") {
    return payload.message.slice(0, 400);
  }
  return fallback;
}

export async function GET(request: NextRequest) {
  if (!originIsAllowed(request)) return jsonError(403, "origin_forbidden", "Origem não autorizada.");
  try {
    // Initialize/refresh the Woo cart session before asking for checkout data.
    // The first call may mint a Cart-Token; the second call must use that token
    // in the same server request instead of racing the browser's Set-Cookie.
    const cartResult = await wooRequest("/cart", "GET");
    if (!cartResult.response.ok) {
      return applyToken(
        jsonError(cartResult.response.status || 502, "cart_unavailable", upstreamMessage(cartResult.payload, "Não foi possível iniciar a sessão do carrinho.")),
        cartResult.token,
      );
    }
    const result = await wooRequest("/checkout", "GET", undefined, cartResult.token);
    const checkout = result.response.ok ? sanitizeCheckout(result.payload) : null;
    if (!checkout) {
      return applyToken(
        jsonError(result.response.status || 502, "checkout_unavailable", upstreamMessage(result.payload, "Não foi possível carregar os dados de entrega.")),
        result.token || cartResult.token,
      );
    }
    return applyToken(
      NextResponse.json({
        checkout,
        checkout_enabled: checkoutIsEnabled(),
        required_mode: requiredCheckoutMode(),
      }, { headers: { "Cache-Control": "private, no-store, max-age=0" } }),
      result.token || cartResult.token,
    );
  } catch {
    return jsonError(502, "woocommerce_unavailable", "O serviço de checkout está temporariamente indisponível.");
  }
}

export async function POST(request: NextRequest) {
  if (!originIsAllowed(request)) return jsonError(403, "origin_forbidden", "Origem não autorizada.");
  if (!checkoutIsEnabled()) {
    return jsonError(503, "checkout_mode_not_configured", "O ambiente de pagamento ainda não foi habilitado para este deployment.");
  }

  let input: unknown;
  try {
    const rawBody = await request.text();
    if (rawBody.length > 32_768) return jsonError(413, "payload_too_large", "Requisição muito grande.");
    input = JSON.parse(rawBody);
  } catch {
    return jsonError(400, "invalid_json", "O corpo da requisição deve ser JSON válido.");
  }

  try {
    const cartResult = await wooRequest("/cart", "GET");
    if (!cartResult.response.ok || !cartResult.payload || typeof cartResult.payload !== "object") {
      return applyToken(jsonError(502, "cart_unavailable", "Não foi possível validar o carrinho antes do pagamento."), cartResult.token);
    }
    const cart = cartResult.payload as { items_count?: number; totals?: { total_price?: string }; payment_methods?: string[] };
    if (!Number(cart.items_count || 0)) {
      return applyToken(jsonError(409, "empty_cart", "Seu carrinho está vazio."), cartResult.token);
    }

    const serverTotal = typeof cart.totals?.total_price === "string" ? cart.totals.total_price : "";
    if (!/^[0-9]+$/.test(serverTotal)) {
      return applyToken(jsonError(502, "invalid_server_total", "O WooCommerce não retornou um total válido para o pedido."), cartResult.token);
    }
    const trustedInput = input && typeof input === "object" && !Array.isArray(input)
      ? { ...(input as Record<string, unknown>), expected_total: serverTotal }
      : input;
    const payload = buildCheckoutPayload(trustedInput, cart.payment_methods || []);
    if ("error" in payload && typeof payload.error === "string") {
      return applyToken(jsonError(400, payload.error, "Confira os dados de entrega e a forma de pagamento."), cartResult.token);
    }
    if (!("body" in payload)) {
      return applyToken(jsonError(400, "invalid_checkout_payload", "Confira os dados de entrega e a forma de pagamento."), cartResult.token);
    }

    const result = await wooRequest("/checkout", "POST", payload.body, cartResult.token);
    const checkout = result.response.ok ? sanitizeCheckout(result.payload) : null;
    if (!checkout) {
      const code = result.payload && typeof result.payload === "object" && "code" in result.payload && typeof result.payload.code === "string"
        ? result.payload.code
        : "checkout_rejected";
      const status = result.response.status || 502;
      return applyToken(
        jsonError(status, code, upstreamMessage(result.payload, "O WooCommerce não conseguiu processar o pedido.")),
        result.token || cartResult.token,
      );
    }

    return applyToken(
      NextResponse.json({ checkout }, {
        status: result.response.status,
        headers: { "Cache-Control": "private, no-store, max-age=0" },
      }),
      result.token || cartResult.token,
    );
  } catch {
    return jsonError(502, "woocommerce_unavailable", "Não foi possível comunicar com o WooCommerce.");
  }
}
