"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { SiteFooter, SiteHeader } from "@/components/storefront-shared";

type Address = {
  first_name?: string;
  last_name?: string;
  company?: string;
  address_1?: string;
  address_2?: string;
  city?: string;
  state?: string;
  postcode?: string;
  country?: string;
  email?: string;
  phone?: string;
  [key: string]: string | undefined;
};
type ShippingRate = {
  rate_id: string;
  name?: string;
  description?: string;
  price?: string;
  currency_code?: string;
  currency_minor_unit?: number;
  delivery_time?: string;
  selected?: boolean;
  package_id?: number;
};
type ShippingPackage = {
  package_id?: number;
  name?: string;
  shipping_rates?: ShippingRate[];
};
type Cart = {
  items: { key: string; name: string; quantity: number }[];
  items_count: number;
  totals: Record<string, string | number> & { total_price?: string; total_shipping?: string; currency_code?: string; currency_minor_unit?: number };
  payment_methods: string[];
  shipping_rates: ShippingPackage[];
  needs_shipping?: boolean;
  has_calculated_shipping?: boolean;
};
type Checkout = {
  billing_address?: Address;
  shipping_address?: Address;
  payment_method?: string;
};
type FormAddress = {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  postcode: string;
  address_1: string;
  address_2: string;
  city: string;
  state: string;
  country: string;
  number: string;
  neighborhood: string;
};
const EMPTY: FormAddress = {
  first_name: "", last_name: "", email: "", phone: "", postcode: "",
  address_1: "", address_2: "", city: "", state: "", country: "BR",
  number: "", neighborhood: "",
};
const PAYMENT_PRO = "woo-mercado-pago-basic";
const STATES = [
  ["AC","Acre"],["AL","Alagoas"],["AP","Amapá"],["AM","Amazonas"],["BA","Bahia"],
  ["CE","Ceará"],["DF","Distrito Federal"],["ES","Espírito Santo"],["GO","Goiás"],
  ["MA","Maranhão"],["MT","Mato Grosso"],["MS","Mato Grosso do Sul"],["MG","Minas Gerais"],
  ["PA","Pará"],["PB","Paraíba"],["PR","Paraná"],["PE","Pernambuco"],["PI","Piauí"],
  ["RJ","Rio de Janeiro"],["RN","Rio Grande do Norte"],["RS","Rio Grande do Sul"],
  ["RO","Rondônia"],["RR","Roraima"],["SC","Santa Catarina"],["SP","São Paulo"],
  ["SE","Sergipe"],["TO","Tocantins"],
] as const;

function toMoney(value: string | number | undefined, total: Cart["totals"]) {
  const minor = Number(total.currency_minor_unit ?? 2);
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: total.currency_code || "BRL" })
    .format(Number(value || 0) / Math.pow(10, minor));
}
function digits(value: string, limit = 14) { return value.replace(/\D/g, "").slice(0, limit); }
function documentValue(value: string) { return value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 14); }
function cep(value: string) {
  const d = digits(value, 8);
  return d.length > 5 ? d.slice(0, 5) + "-" + d.slice(5) : d;
}
function fromAddress(address?: Address): FormAddress {
  return {
    first_name: address?.first_name || "",
    last_name: address?.last_name || "",
    email: address?.email || "",
    phone: address?.phone || "",
    postcode: cep(address?.postcode || ""),
    address_1: address?.address_1 || "",
    address_2: address?.address_2 || "",
    city: address?.city || "",
    state: address?.state || "",
    country: address?.country || "BR",
    number: address?.["unrush/address-number"] || "",
    neighborhood: address?.["unrush/neighborhood"] || "",
  };
}
function addressPayload(address: FormAddress): Address {
  return {
    first_name: address.first_name.trim(),
    last_name: address.last_name.trim(),
    email: address.email.trim(),
    phone: digits(address.phone, 13),
    postcode: digits(address.postcode, 8),
    address_1: address.address_1.trim(),
    address_2: address.address_2.trim(),
    city: address.city.trim(),
    state: address.state,
    country: "BR",
    "unrush/address-number": address.number.trim(),
    "unrush/neighborhood": address.neighborhood.trim(),
  };
}
function requiredValid(a: FormAddress, document: string) {
  return Boolean(
    a.first_name.trim() && a.last_name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email.trim())
    && digits(a.phone).length >= 10 && digits(a.postcode).length === 8
    && a.address_1.trim() && a.number.trim() && a.neighborhood.trim()
    && a.city.trim() && a.state && [11,14].includes(documentValue(document).length)
  );
}
async function readCartAction(body?: unknown) {
  const response = await fetch("/api/cart", {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    credentials: "same-origin",
    cache: "no-store",
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.cart) {
    throw new Error(payload.message || "Não foi possível atualizar seu pedido.");
  }
  return payload.cart as Cart;
}

export default function CheckoutPageClient() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [billing, setBilling] = useState<FormAddress>(EMPTY);
  const [shipping, setShipping] = useState<FormAddress>(EMPTY);
  const [sameAddress, setSameAddress] = useState(true);
  const [document, setDocument] = useState("");
  const [rates, setRates] = useState<{packageId:number;rate:ShippingRate}[]>([]);
  const [selectedRate, setSelectedRate] = useState("");
  const [shippingCalculated, setShippingCalculated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [checkoutEnabled, setCheckoutEnabled] = useState(false);

  const load = useCallback(async () => {
    try {
      const [checkoutResponse, nextCart] = await Promise.all([
        fetch("/api/checkout", { cache: "no-store", credentials: "same-origin" }),
        readCartAction(),
      ]);
      const checkoutPayload = await checkoutResponse.json().catch(() => ({}));
      if (!checkoutResponse.ok || !checkoutPayload.checkout) {
        throw new Error(checkoutPayload.message || "Não foi possível iniciar o checkout.");
      }
      if (!nextCart.items?.length) {
        window.location.replace("/carrinho");
        return;
      }
      const data = checkoutPayload.checkout as Checkout;
      setCheckoutEnabled(Boolean(checkoutPayload.checkout_enabled));
      setBilling(fromAddress(data.billing_address));
      setShipping(fromAddress(data.shipping_address));
      setCart(nextCart);
      setDocument(documentValue((data as Checkout & { additional_fields?: Record<string,string> }).additional_fields?.["unrush/document"] || ""));
      const existingPackages = flattenRates(nextCart.shipping_rates || []);
      setRates(existingPackages);
      const selected = existingPackages.find((entry) => entry.rate.selected);
      setSelectedRate(selected ? String(selected.packageId) + "|" + selected.rate.rate_id : "");
      setShippingCalculated(Boolean(nextCart.has_calculated_shipping && existingPackages.length));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível carregar o checkout.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  function flattenRates(packages: ShippingPackage[]) {
    return packages.flatMap((pkg) => (pkg.shipping_rates || []).map((rate) => ({
      packageId: Number(pkg.package_id ?? rate.package_id ?? 0),
      rate,
    })));
  }

  const paymentAvailable = checkoutEnabled && Boolean(cart?.payment_methods?.includes(PAYMENT_PRO));
  const chosenRate = rates.find((entry) => String(entry.packageId) + "|" + entry.rate.rate_id === selectedRate);
  const formattedDocument = useMemo(() => {
    const d = documentValue(document);
    if (d.length <= 11) {
      return d.length > 9 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{0,2})/, "$1.$2.$3-$4") :
        d.length > 6 ? d.replace(/(\d{3})(\d{3})(\d{0,3})/, "$1.$2.$3") :
        d.length > 3 ? d.replace(/(\d{3})(\d{0,3})/, "$1.$2") : d;
    }
    return d.replace(/([0-9A-Z]{2})([0-9A-Z]{3})([0-9A-Z]{3})([0-9A-Z]{4})([0-9]{0,2})/, "$1.$2.$3/$4-$5");
  }, [document]);

  async function calculateShipping() {
    setError("");
    if (!requiredValid(billing, document)) {
      setError("Preencha os dados de cobrança, CPF/CNPJ e endereço antes de calcular o frete.");
      return;
    }
    const destination = sameAddress ? billing : shipping;
    if (!requiredValid({ ...destination, email: billing.email, phone: billing.phone }, document)) {
      setError("Preencha os dados do endereço de entrega.");
      return;
    }

    setCalculating(true);
    try {
      const next = await readCartAction({
        action: "update_customer",
        billing_address: addressPayload(billing, document),
        shipping_address: addressPayload(destination, document),
      });
      setCart(next);
      const nextRates = flattenRates(next.shipping_rates || []);
      setRates(nextRates);
      const picked = nextRates.find((entry) => entry.rate.selected);
      setSelectedRate(picked ? String(picked.packageId) + "|" + picked.rate.rate_id : "");
      setShippingCalculated(true);
      if (!nextRates.length && next.needs_shipping !== false) {
        setError("Não encontramos uma opção de frete para esse endereço. Confira o CEP e os dados informados.");
      }
      window.dispatchEvent(new CustomEvent("unrush:cart-updated", { detail: { count: next.items_count } }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao calcular o frete.");
    } finally {
      setCalculating(false);
    }
  }

  async function chooseRate(packageId: number, rateId: string) {
    setError("");
    setSelectedRate(String(packageId) + "|" + rateId);
    try {
      const next = await readCartAction({ action: "select_shipping_rate", package_id: packageId, rate_id: rateId });
      setCart(next);
      const nextRates = flattenRates(next.shipping_rates || []);
      setRates(nextRates);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível selecionar essa entrega.");
      setSelectedRate("");
    }
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!cart?.items.length) { setError("Seu carrinho está vazio."); return; }
    if (!shippingCalculated || (cart.needs_shipping !== false && !chosenRate)) {
      setError("Calcule e selecione uma opção de entrega antes de finalizar.");
      return;
    }
    if (!paymentAvailable) {
      setError("O Checkout Pro do Mercado Pago não está habilitado no WooCommerce.");
      return;
    }
    setSubmitting(true);
    try {
      const currentCart = await readCartAction();
      const expectedTotal = String(currentCart.totals?.total_price ?? "");
      const destination = sameAddress ? billing : shipping;
      const body = {
        billing_address: addressPayload(billing),
        shipping_address: addressPayload(destination),
        additional_fields: { "unrush/document": documentValue(document) },
        payment_method: PAYMENT_PRO,
        expected_total: expectedTotal,
        customer_note: note,
        extensions: {
          woo_better_phone: {
            billing_phone: digits(billing.phone, 13),
            shipping_phone: digits(billing.phone, 13),
          },
          woo_better_cellphone: {
            billing_cellphone: digits(billing.phone, 13),
            shipping_cellphone: digits(billing.phone, 13),
          },
          woo_better_phone_country: {
            billing_phone_country_code: "+55",
            shipping_phone_country_code: "+55",
          },
        },
      };
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.checkout) {
        throw new Error(payload.message || "O WooCommerce não conseguiu concluir seu pedido.");
      }
      const redirectUrl = payload.checkout.payment_result?.redirect_url;
      if (!redirectUrl) {
        throw new Error("O WooCommerce criou uma resposta sem URL de pagamento. O pedido não foi encaminhado.");
      }
      const paymentUrl = new URL(redirectUrl);
      if (paymentUrl.protocol !== "https:") throw new Error("O link de pagamento retornado não é seguro.");
      window.location.assign(paymentUrl.toString());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível iniciar o pagamento.");
      setSubmitting(false);
    }
  }

  const input = (label: string, key: keyof FormAddress, value: FormAddress, setter: (next: FormAddress) => void, opts: {required?:boolean;type?:string;placeholder?:string} = {}) => (
    <label className="unr-checkout-field">
      <span>{label}{opts.required === false ? " (opcional)" : ""}</span>
      <input
        type={opts.type || "text"}
        value={value[key]}
        required={opts.required !== false}
        placeholder={opts.placeholder || ""}
        autoComplete={key}
        onChange={(event) => setter({ ...value, [key]: key === "postcode" ? cep(event.target.value) : event.target.value })}
      />
    </label>
  );

  return (
    <div id="unrush-storefront">
      <SiteHeader />
      <main id="conteudo" className="unr-checkout-page">
        <div className="unr-container">
          <p className="unr-eyebrow">UNRUSH / GARAGE FILES / FINALIZAR</p>
          <div className="unr-commerce-title-row">
            <div><h1>ÚLTIMO <em>PASSO.</em></h1><p>Informe o destino. O WooCommerce calcula o frete e prepara seu pagamento.</p></div>
            <span className="unr-resultcount">{String(cart?.items_count || 0).padStart(2, "0")} ITENS</span>
          </div>

          {error && <div className="unr-cart-alert" role="alert">{error}</div>}
          {loading ? <div className="unr-cart-loading" role="status">PREPARANDO CHECKOUT…</div> : cart?.items.length ? (
            <form className="unr-checkout-layout" onSubmit={submitOrder}>
              <div className="unr-checkout-main">
                <section className="unr-checkout-section">
                  <p className="unr-eyebrow">01 / IDENTIFICAÇÃO</p>
                  <h2>QUEM ESTÁ <em>COMPRANDO?</em></h2>
                  <div className="unr-checkout-grid">
                    {input("Nome", "first_name", billing, setBilling, {required:true})}
                    {input("Sobrenome", "last_name", billing, setBilling, {required:true})}
                    {input("E-mail", "email", billing, setBilling, {required:true,type:"email"})}
                    {input("Celular", "phone", billing, setBilling, {required:true,type:"tel",placeholder:"DDD + número"})}
                    <label className="unr-checkout-field">
                      <span>CPF ou CNPJ</span>
                      <input type="text" inputMode="text" autoComplete="off" required maxLength={18} value={formattedDocument} onChange={(event)=>setDocument(documentValue(event.target.value))} placeholder="000.000.000-00" />
                    </label>
                  </div>
                </section>

                <section className="unr-checkout-section">
                  <p className="unr-eyebrow">02 / ENTREGA</p>
                  <h2>ONDE VAI <em>CHEGAR?</em></h2>
                  <div className="unr-checkout-grid">
                    {input("CEP", "postcode", billing, setBilling, {required:true,placeholder:"00000-000"})}
                    {input("Rua / Avenida", "address_1", billing, setBilling, {required:true})}
                    {input("Número", "number", billing, setBilling, {required:true})}
                    {input("Bairro", "neighborhood", billing, setBilling, {required:true})}
                    {input("Complemento", "address_2", billing, setBilling, {required:false})}
                    {input("Cidade", "city", billing, setBilling, {required:true})}
                    <label className="unr-checkout-field">
                      <span>Estado</span>
                      <select required value={billing.state} onChange={(event)=>setBilling({...billing,state:event.target.value})}>
                        <option value="">Selecione</option>
                        {STATES.map(([code,name])=><option key={code} value={code}>{name}</option>)}
                      </select>
                    </label>
                  </div>
                  <label className="unr-checkout-same">
                    <input type="checkbox" checked={sameAddress} onChange={(event)=>setSameAddress(event.target.checked)} />
                    <span>Endereço de cobrança e entrega são iguais</span>
                  </label>
                  {!sameAddress && (
                    <div className="unr-checkout-shipping">
                      <h3>ENDEREÇO DE ENTREGA</h3>
                      <div className="unr-checkout-grid">
                        {input("Nome", "first_name", shipping, setShipping, {required:true})}
                        {input("Sobrenome", "last_name", shipping, setShipping, {required:true})}
                        {input("CEP", "postcode", shipping, setShipping, {required:true})}
                        {input("Rua / Avenida", "address_1", shipping, setShipping, {required:true})}
                        {input("Número", "number", shipping, setShipping, {required:true})}
                        {input("Bairro", "neighborhood", shipping, setShipping, {required:true})}
                        {input("Complemento", "address_2", shipping, setShipping, {required:false})}
                        {input("Cidade", "city", shipping, setShipping, {required:true})}
                        <label className="unr-checkout-field"><span>Estado</span><select required value={shipping.state} onChange={(event)=>setShipping({...shipping,state:event.target.value})}><option value="">Selecione</option>{STATES.map(([code,name])=><option key={code} value={code}>{name}</option>)}</select></label>
                      </div>
                    </div>
                  )}
                  <button className="unr-button unr-checkout-calculate" type="button" onClick={() => void calculateShipping()} disabled={calculating}>
                    {calculating ? "CALCULANDO…" : "CALCULAR FRETE"} <span>↗</span>
                  </button>
                  {shippingCalculated && rates.length > 0 && (
                    <div className="unr-checkout-rates">
                      <p className="unr-eyebrow">OPÇÕES DE ENTREGA</p>
                      {rates.map(({packageId,rate})=>(
                        <label className={"unr-shipping-rate"+(selectedRate===String(packageId)+"|"+rate.rate_id?" is-selected":"")} key={packageId+"-"+rate.rate_id}>
                          <input type="radio" name="shipping-rate" checked={selectedRate===String(packageId)+"|"+rate.rate_id} onChange={()=>void chooseRate(packageId,rate.rate_id)} />
                          <span><strong>{rate.name || rate.rate_id}</strong>{rate.delivery_time&&<small>{rate.delivery_time}</small>}</span>
                          <b>{toMoney(rate.price,cart.totals)}</b>
                        </label>
                      ))}
                    </div>
                  )}
                </section>

                <section className="unr-checkout-section">
                  <p className="unr-eyebrow">03 / PAGAMENTO</p>
                  <h2>ESCOLHA COMO <em>FINALIZAR.</em></h2>
                  {paymentAvailable ? (
                    <label className="unr-payment-choice">
                      <input type="radio" checked readOnly />
                      <span><strong>Mercado Pago — Checkout Pro</strong><small>Pagamento seguro no ambiente do Mercado Pago. Pix, cartão e outros métodos dependem da configuração da sua conta.</small></span>
                    </label>
                  ) : (
                    <p className="unr-cart-alert">O pagamento ainda não foi habilitado neste ambiente. O Checkout Pro será liberado depois que o sandbox do Mercado Pago e o retorno dos pedidos forem testados.</p>
                  )}
                  <label className="unr-checkout-field unr-checkout-note"><span>Observações do pedido (opcional)</span><textarea rows={3} maxLength={500} value={note} onChange={(event)=>setNote(event.target.value)} /></label>
                </section>
              </div>

              <aside className="unr-checkout-summary">
                <p className="unr-eyebrow">RESUMO DO PEDIDO</p>
                {cart.items.map((item)=><div className="unr-checkout-summary-item" key={item.key}><span>{item.quantity}× {item.name}</span></div>)}
                <div><span>Itens</span><strong>{toMoney(cart.totals.total_items,cart.totals)}</strong></div>
                <div><span>Frete</span><strong>{toMoney(cart.totals.total_shipping,cart.totals)}</strong></div>
                <div className="unr-cart-total"><span>Total</span><strong>{toMoney(cart.totals.total_price,cart.totals)}</strong></div>
                <p className="unr-cart-summary-note">O valor é calculado pelo WooCommerce. A confirmação final ocorre no Mercado Pago e retorna para a UNRUSH.</p>
                <button className="unr-button unr-checkout-submit" type="submit" disabled={submitting || !shippingCalculated || !paymentAvailable || (cart.needs_shipping !== false && !chosenRate)} aria-busy={submitting}>
                  {submitting ? "REDIRECIONANDO…" : "IR PARA PAGAMENTO"} <span>↗</span>
                </button>
                <Link href="/carrinho" className="unr-continue-shopping">← VOLTAR AO CARRINHO</Link>
              </aside>
            </form>
          ) : (
            <div className="unr-cart-empty">
              <h2>SEU PEDIDO<br/><em>ESTÁ VAZIO.</em></h2>
              <p>Escolha uma peça antes de continuar.</p>
              <Link className="unr-button" href="/loja">EXPLORAR O DROP <span>↗</span></Link>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
