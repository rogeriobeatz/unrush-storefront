"use client";
import {useMemo,useState} from "react";
import type {StoreProduct} from "@/lib/woocommerce";

export default function ProductPurchase({product}:{product:StoreProduct}) {
 const sizeAttribute=product.attributes?.find(a=>a.has_variations);
 const variations=product.variations||[];
 const availableSizes=useMemo(()=>variations.map(v=>{
  const value=v.attributes.find(a=>a.name.toLowerCase()===(sizeAttribute?.name||"tamanho").toLowerCase())?.value||v.attributes[0]?.value||"";
  return {id:v.id,value:value.toUpperCase(),rawValue:value};
 }),[variations,sizeAttribute]);
 const [selected,setSelected]=useState("");
 const selectedVariation=availableSizes.find(v=>v.value.toLowerCase()===selected.toLowerCase());
 const cannotPurchase=!product.is_purchasable;
 const needsSize=product.type==="variable"&&availableSizes.length>0&&!selectedVariation;
 const addUrl=useMemo(()=>{
  const url=new URL("https://wp.unrush.com.br/cart/");
  url.searchParams.set("add-to-cart",String(product.id));
  url.searchParams.set("variation_id",String(selectedVariation?.id||""));
  url.searchParams.set("quantity","1");
  if(sizeAttribute){
   const attributeKey=sizeAttribute.taxonomy||sizeAttribute.name.toLowerCase().trim().replace(/\\s+/g,"-");
   const attributeValue=sizeAttribute.taxonomy?selectedVariation?.rawValue.toLowerCase():selectedVariation?.rawValue;
   url.searchParams.set("attribute_"+attributeKey,attributeValue||"");
  }
  return url.toString();
 },[product.id,selectedVariation,sizeAttribute]);
 return <div className="unr-purchase-panel" id="comprar">
  {availableSizes.length>0&&<div id="tamanhos"><p className="unr-eyebrow">SELECIONE O TAMANHO</p><div className="unr-size-list" role="group" aria-label="Selecionar tamanho">
   {availableSizes.map(size=><button type="button" key={size.id} className={"unr-size-option"+(selected===size.value?" active":"")} aria-pressed={selected===size.value} onClick={()=>setSelected(size.value)}>{size.value}</button>)}
  </div></div>}
  <div className="unr-product-actions">
   {cannotPurchase?<div className="unr-state"><strong>INDISPONÍVEL NO MOMENTO</strong><p>Esta peça não está configurada como comprável no WooCommerce.</p></div>:needsSize?<a className="unr-button unr-add-to-cart unr-select-size-cta" href="#tamanhos">ESCOLHA UM TAMANHO <span>↓</span></a>:<a className="unr-button unr-add-to-cart" href={addUrl}>ADICIONAR AO CARRINHO <span>↗</span></a>}
  </div>
  <p className="unr-product-shipping-note">Produzida sob demanda. Frete calculado no carrinho conforme o CEP. Seu pedido é processado com segurança pela UNRUSH.</p>
 </div>;
}