"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { SiteFooter, SiteHeader } from "@/components/storefront-shared";

type Money = {
  price?: string;
  currency_code?: string;
  currency_minor_unit?: number;
  currency_prefix?: string;
  currency_suffix?: string;
  currency_symbol?: string;
  currency_decimal_separator?: string;
  currency_thousand_separator?: string;
};
type CartItem = {
  key: string;
  id: number;
  name: string;
  permalink?: string;
  quantity: number;
  images?: { src: string; thumbnail?: string; alt?: string }[];
  variation?: { attribute: string; value: string }[];
  prices?: Money;
  totals?: { line_total?: string; currency_code?: string; currency_minor_unit?: number };
  quantity_limits?: { minimum?: number; maximum?: number; editable?: boolean };
};
type Cart = {
  items: CartItem[];
  coupons: { code: string; discount_type?: string; totals?: { total_discount?: string } }[];
  totals: Record<string, string | number> & Money;
  items_count: number;
  shipping_rates: unknown[];
};

function money(value: string | number | undefined, data?: Money) {
  const minor = Number(data?.currency_minor_unit ?? 2);
  const amount = Number(value ?? 0) / Math.pow(10, minor);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: data?.currency_code || "BRL",
  }).format(Number.isFinite(amount) ? amount : 0);
}

async function cartAction(body?: unknown) {
  const response = await fetch("/api/cart", {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    credentials: "same-origin",
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.cart) {
    throw new Error(payload.message || "Não foi possível atualizar seu carrinho.");
  }
  return payload.cart as Cart;
}

export default function CartPageClient() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState("");
  const [coupon, setCoupon] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setError("");
    try {
      const next = await cartAction();
      setCart(next);
      window.dispatchEvent(new CustomEvent("unrush:cart-updated", { detail: { count: next.items_count } }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível carregar o carrinho.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const subtotal = useMemo(() => {
    if (!cart) return "R$ 0,00";
    return money(cart.totals?.total_items, cart.totals);
  }, [cart]);

  async function mutate(key: string, body: unknown) {
    setBusyKey(key);
    setError("");
    try {
      const next = await cartAction(body);
      setCart(next);
      window.dispatchEvent(new CustomEvent("unrush:cart-updated", { detail: { count: next.items_count } }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "A alteração não foi concluída.");
    } finally {
      setBusyKey("");
    }
  }

  async function applyCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = coupon.trim();
    if (!code) return;
    await mutate("coupon", { action: "apply_coupon", code });
    setCoupon("");
  }

  return (
    <div id="unrush-storefront">
      <SiteHeader />
      <main id="conteudo" className="unr-cart-page">
        <div className="unr-container">
          <p className="unr-eyebrow">UNRUSH / GARAGE FILES / SUA COMPRA</p>
          <div className="unr-commerce-title-row">
            <div><h1>SUA <em>GARAGEM.</em></h1><p>Confira as peças, os tamanhos e as quantidades antes de seguir.</p></div>
            <span className="unr-resultcount">{String(cart?.items_count ?? 0).padStart(2, "0")} ITENS</span>
          </div>

          {error && <div className="unr-cart-alert" role="alert">{error}</div>}
          {loading ? (
            <div className="unr-cart-loading" role="status">CARREGANDO SUA GARAGEM…</div>
          ) : cart && cart.items.length > 0 ? (
            <div className="unr-cart-layout">
              <section className="unr-cart-items" aria-label="Itens do carrinho">
                {cart.items.map((item) => {
                  const image = item.images?.[0];
                  const variationLabel = (item.variation || []).map((v) => v.value).filter(Boolean).join(" / ");
                  const limit = item.quantity_limits?.maximum ?? 99;
                  return (
                    <article className="unr-cart-item" key={item.key}>
                      <Link className="unr-cart-item-image" href={item.permalink?.replace("https://wp.unrush.com.br", "") || "/loja"}>
                        {image ? <img src={image.thumbnail || image.src} alt={image.alt || item.name} /> : <span>UNRUSH</span>}
                      </Link>
                      <div className="unr-cart-item-info">
                        <h2>{item.name.replace(/^Camiseta\s+/i, "")}</h2>
                        {variationLabel && <p className="unr-cart-variation">TAMANHO: {variationLabel}</p>}
                        <p className="unr-cart-unit-price">{money(item.prices?.price, item.prices)} / unidade</p>
                        <div className="unr-cart-item-actions">
                          <div className="unr-quantity-control" aria-label={"Quantidade de " + item.name}>
                            <button type="button" disabled={busyKey === item.key || item.quantity <= 1} onClick={() => void mutate(item.key, { action: "update", key: item.key, quantity: item.quantity - 1 })} aria-label="Diminuir quantidade">−</button>
                            <output aria-live="polite">{item.quantity}</output>
                            <button type="button" disabled={busyKey === item.key || item.quantity >= limit} onClick={() => void mutate(item.key, { action: "update", key: item.key, quantity: item.quantity + 1 })} aria-label="Aumentar quantidade">+</button>
                          </div>
                          <button className="unr-cart-remove" type="button" disabled={busyKey === item.key} onClick={() => void mutate(item.key, { action: "remove", key: item.key })}>REMOVER</button>
                        </div>
                      </div>
                      <strong className="unr-cart-line-total">{money(item.totals?.line_total, item.prices)}</strong>
                    </article>
                  );
                })}

                <form className="unr-coupon-form" onSubmit={applyCoupon}>
                  <label htmlFor="unr-coupon">CUPOM DE DESCONTO</label>
                  <div><input id="unr-coupon" value={coupon} onChange={(event) => setCoupon(event.target.value)} placeholder="Digite seu cupom" maxLength={100} /><button type="submit" disabled={!coupon.trim() || busyKey === "coupon"}>APLICAR</button></div>
                </form>
                {cart.coupons.length > 0 && <div className="unr-applied-coupons">{cart.coupons.map((item) => <div key={item.code}><span>{item.code}</span><button type="button" onClick={() => void mutate("coupon", { action: "remove_coupon", code: item.code })}>REMOVER CUPOM</button></div>)}</div>}
              </section>

              <aside className="unr-cart-summary">
                <p className="unr-eyebrow">RESUMO DO PEDIDO</p>
                <div><span>Subtotal</span><strong>{subtotal}</strong></div>
                {Number(cart.totals?.total_discount ?? 0) > 0 && <div><span>Descontos</span><strong>− {money(cart.totals.total_discount, cart.totals)}</strong></div>}
                <div><span>Frete</span><span className="unr-cart-muted">Calculado no checkout</span></div>
                <div className="unr-cart-total"><span>Total atual</span><strong>{money(cart.totals?.total_price, cart.totals)}</strong></div>
                <p className="unr-cart-summary-note">O valor final será recalculado pelo WooCommerce depois do endereço e da escolha de entrega.</p>
                <Link className="unr-button unr-cart-checkout" href="/checkout">CONTINUAR PARA ENTREGA <span>↗</span></Link>
                <Link className="unr-continue-shopping" href="/loja">← CONTINUAR EXPLORANDO</Link>
              </aside>
            </div>
          ) : (
            <div className="unr-cart-empty">
              <span className="unr-cart-empty-index">GARAGE / 000</span>
              <h2>SUA GARAGEM<br/><em>AINDA ESTÁ VAZIA.</em></h2>
              <p>Escolha uma peça do Drop 001 para começar.</p>
              <Link className="unr-button" href="/loja">EXPLORAR O DROP <span>↗</span></Link>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
