import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { buildCartAction, sanitizeCart } from "@/lib/store-api-cart";
import { getCartTokenMaxAge } from "@/lib/cart-token";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const CART_COOKIE = "unrush_cart_token";

function storeApiBase() {
  const configured = process.env.WC_URL || process.env.NEXT_PUBLIC_WC_URL;
  if (!configured) throw new Error("WooCommerce Store API URL is not configured.");
  const base = configured.replace(/\/$/, "");
  return base.endsWith("/wp-json/wc/store/v1") ? base : base + "/wp-json/wc/store/v1";
}

function originIsAllowed(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) return false;
  const fetchSite = request.headers.get("sec-fetch-site");
  return fetchSite !== "cross-site";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function jsonError(status: number, code: string, message: string) {
  return NextResponse.json({ error: code, message }, {
    status,
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}

async function forwardToWoo(path: string, method: "GET" | "POST", body?: unknown) {
  const cookieStore = await cookies();
  const token = cookieStore.get(CART_COOKIE)?.value;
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
  const nextToken = response.headers.get("Cart-Token");
  let payload: unknown;
  const text = await response.text();
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = { message: "A resposta do WooCommerce não veio em JSON válido." };
  }
  return { response, payload, nextToken };
}

function attachCartCookie(response: NextResponse, token: string | null) {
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

export async function GET(request: NextRequest) {
  if (!originIsAllowed(request)) return jsonError(403, "origin_forbidden", "Origem não autorizada.");
  try {
    const result = await forwardToWoo("/cart", "GET");
    const data = result.response.ok ? sanitizeCart(result.payload) : null;
    const response = data
      ? NextResponse.json({ cart: data }, { headers: { "Cache-Control": "private, no-store, max-age=0" } })
      : jsonError(result.response.status || 502, "cart_unavailable", "Não foi possível carregar o carrinho.");
    return attachCartCookie(response, result.nextToken);
  } catch {
    return jsonError(502, "woocommerce_unavailable", "O serviço de carrinho está temporariamente indisponível.");
  }
}

export async function POST(request: NextRequest) {
  if (!originIsAllowed(request)) return jsonError(403, "origin_forbidden", "Origem não autorizada.");
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 16_384) return jsonError(413, "payload_too_large", "Requisição muito grande.");

  let input: unknown;
  try {
    const rawBody = await request.text();
    if (rawBody.length > 16_384) return jsonError(413, "payload_too_large", "Requisição muito grande.");
    input = JSON.parse(rawBody);
  } catch {
    return jsonError(400, "invalid_json", "O corpo da requisição deve ser JSON válido.");
  }

  const action = buildCartAction(input);
  if ("error" in action && typeof action.error === "string") {
    return jsonError(400, action.error, "Ação de carrinho inválida.");
  }
  if (!("path" in action) || typeof action.path !== "string" || !("body" in action)) {
    return jsonError(400, "invalid_action", "Ação de carrinho inválida.");
  }
  try {
    const result = await forwardToWoo(action.path, "POST", action.body);
    const cart = result.response.ok ? sanitizeCart(result.payload) : null;
    const payload = result.response.ok && cart
      ? { cart }
      : { error: "woocommerce_cart_error", message: isRecord(result.payload) && typeof result.payload.message === "string"
          ? result.payload.message.slice(0, 300)
          : "O WooCommerce recusou a alteração do carrinho.",
          code: isRecord(result.payload) && typeof result.payload.code === "string" ? result.payload.code : undefined };
    const response = NextResponse.json(payload, {
      status: result.response.status,
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
    return attachCartCookie(response, result.nextToken);
  } catch {
    return jsonError(502, "woocommerce_unavailable", "O serviço de carrinho está temporariamente indisponível.");
  }
}
