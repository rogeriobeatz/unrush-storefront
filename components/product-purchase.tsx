"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { StoreProduct } from "@/lib/woocommerce";
import { getAvailableSizes, isPurchaseBlocked } from "@/lib/variation-selection";

export default function ProductPurchase({ product }: { product: StoreProduct }) {
  const router = useRouter();
  const sizeAttribute = product.attributes?.find((attribute) => attribute.has_variations);
  const availableSizes = useMemo(
    () => getAvailableSizes(product.variations || [], sizeAttribute),
    [product.variations, sizeAttribute],
  );
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const selectedVariation = availableSizes.find((size) => size.value.toLowerCase() === selected.toLowerCase());
  const cannotPurchase = isPurchaseBlocked(product, availableSizes);
  const needsSize = product.type === "variable" && availableSizes.length > 0 && !selectedVariation;

  async function addToCart() {
    if (busy || cannotPurchase || needsSize) return;
    setBusy(true);
    setError("");
    try {
      const variation = selectedVariation && sizeAttribute
        ? [{
            attribute: sizeAttribute.taxonomy || sizeAttribute.name,
            value: sizeAttribute.taxonomy
              ? selectedVariation.rawValue.toLocaleLowerCase("pt-BR")
              : selectedVariation.rawValue,
          }]
        : undefined;

      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          action: "add",
          productId: product.id,
          quantity: 1,
          ...(variation ? { variation } : {}),
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.cart) {
        throw new Error(payload.message || "Não foi possível adicionar esta peça ao carrinho.");
      }
      window.dispatchEvent(new CustomEvent("unrush:cart-updated", {
        detail: { count: Number(payload.cart.items_count || 0) },
      }));
      router.push("/carrinho");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao adicionar ao carrinho.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="unr-purchase-panel" id="comprar">
      {availableSizes.length > 0 && (
        <div id="tamanhos">
          <p className="unr-eyebrow">SELECIONE O TAMANHO</p>
          <div className="unr-size-list" role="group" aria-label="Selecionar tamanho">
            {availableSizes.map((size) => (
              <button
                type="button"
                key={size.id}
                className={"unr-size-option" + (selected === size.value ? " active" : "")}
                aria-pressed={selected === size.value}
                onClick={() => setSelected(size.value)}
                disabled={busy}
              >
                {size.value}
              </button>
            ))}
          </div>
          <details className="unr-size-guide">
            <summary>VER TABELA DE MEDIDAS</summary>
            <div className="unr-size-guide-content">
              <p>Medidas da peça em centímetros, com a camiseta aberta e apoiada em uma superfície plana.</p>
              <div className="unr-size-guide-table-wrap">
                <table>
                  <thead><tr><th>Tamanho</th><th>Comprimento</th><th>Largura</th><th>Manga</th></tr></thead>
                  <tbody>
                    <tr><th>P</th><td>71</td><td>52</td><td>24</td></tr>
                    <tr><th>M</th><td>73</td><td>55</td><td>25</td></tr>
                    <tr><th>G</th><td>75</td><td>58</td><td>26</td></tr>
                    <tr><th>GG</th><td>77</td><td>61</td><td>27</td></tr>
                  </tbody>
                </table>
              </div>
              {availableSizes.some((size) => ["G1", "G2", "G3"].includes(size.value)) && (
                <p className="unr-size-guide-pending">As medidas dos tamanhos estendidos serão publicadas após validação da modelagem correspondente.</p>
              )}
              <p className="unr-size-guide-footnote">As medidas podem variar até 5%.</p>
            </div>
          </details>
        </div>
      )}
      <div className="unr-product-actions">
        {cannotPurchase ? (
          <div className="unr-state"><strong>INDISPONÍVEL NO MOMENTO</strong><p>O WooCommerce não retornou uma configuração de compra e variação válida para esta peça.</p></div>
        ) : needsSize ? (
          <a className="unr-button unr-add-to-cart unr-select-size-cta" href="#tamanhos">ESCOLHA UM TAMANHO <span>↓</span></a>
        ) : (
          <button className="unr-button unr-add-to-cart" type="button" onClick={() => void addToCart()} disabled={busy} aria-busy={busy}>
            {busy ? "ADICIONANDO…" : "ADICIONAR AO CARRINHO"} <span aria-hidden="true">{busy ? "…" : "↗"}</span>
          </button>
        )}
      </div>
      {error && <p className="unr-cart-alert" role="alert">{error}</p>}
      <p className="unr-product-shipping-note">Produzida sob demanda. Frete calculado no checkout conforme o CEP. Seu pedido é processado com segurança pela UNRUSH.</p>
    </div>
  );
}
