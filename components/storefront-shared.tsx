"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import type {PointerEvent,KeyboardEvent} from "react";
import type {StoreProduct} from "@/lib/woocommerce";
import {formatPrice,stripHtml} from "@/lib/woocommerce";

export function Icon({name,size=20}:{name:string;size?:number}) {
 const paths:Record<string,React.ReactNode>={
  bag:<><path d="M4 8h16l-1.4 12H5.4L4 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>,
  search:<><circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/></>,
  menu:<path d="M3 6h18M3 12h18M3 18h18"/>,
  close:<path d="M5 5l14 14M19 5 5 19"/>,
  arrow:<path d="M4 12h16m-7-7 7 7-7 7"/>,
  diagonal:<path d="M5 19 19 5M6 5h13v13"/>,
  plus:<path d="M12 5v14M5 12h14"/>
 };
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]||paths.arrow}</svg>;
}
export function Brand({invert=false}:{invert?:boolean}) {
 return <Link className={"unr-brand"+(invert?" unr-brand-light":"")} href="/" aria-label="UNRUSH — início"><img className="unr-brand-image" src="https://wp.unrush.com.br/wp-content/uploads/2026/09/Logotipo-oficial.png" alt="UNRUSH — logotipo oficial" width="886" height="150"/></Link>;
}
export function SiteHeader() {
 const [searchOpen,setSearchOpen]=useState(false),[menuOpen,setMenuOpen]=useState(false),[term,setTerm]=useState("");
 const [cartCount,setCartCount]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();
  const load=async()=>{
   try{
    const response=await fetch("/api/cart",{cache:"no-store",credentials:"same-origin",signal:controller.signal});
    if(!response.ok)return;
    const payload=await response.json();
    setCartCount(Math.max(0,Number(payload.cart?.items_count||0)));
   }catch(error){if(error instanceof Error&&error.name!=="AbortError")return;}
  };
  const update=(event:Event)=>{
   const detail=(event as CustomEvent<{count?:number}>).detail;
   setCartCount(Math.max(0,Number(detail?.count||0)));
  };
  void load();
  window.addEventListener("unrush:cart-updated",update);
  return ()=>{controller.abort();window.removeEventListener("unrush:cart-updated",update)};
 },[]);
 return <>
  <a className="unr-skip" href="#conteudo">Pular para o conteúdo</a>
  <div className="unr-topline"><span>CULTURA AUTOMOTIVA BRASILEIRA</span><span>SLOW OBSESSION™ — CURITIBA / PR</span><span>DROP 001 — GARAGE FILES</span></div>
  <header className="unr-header"><div className="unr-header-grid unr-container">
   <button className="unr-mobile-menu unr-icon-btn" type="button" onClick={()=>setMenuOpen(!menuOpen)} aria-label={menuOpen?"Fechar menu":"Abrir menu"} aria-expanded={menuOpen}><Icon name={menuOpen?"close":"menu"}/></button>
   <Brand/>
   <nav className={"unr-nav"+(menuOpen?" is-open":"")} aria-label="Navegação principal">
    <Link href="/loja">O DROP</Link><Link href="/#manifesto" onClick={()=>setMenuOpen(false)}>MANIFESTO</Link><Link href="/#garage-files" onClick={()=>setMenuOpen(false)}>GARAGE FILES</Link><Link href="/#qualidade" onClick={()=>setMenuOpen(false)}>A PEÇA</Link>
   </nav>
   <div className="unr-header-actions">
    <button className="unr-icon-btn" type="button" aria-label="Buscar produtos" aria-expanded={searchOpen} onClick={()=>setSearchOpen(!searchOpen)}><Icon name={searchOpen?"close":"search"} size={22}/></button>
    <Link href="/carrinho" className="unr-cart-btn" aria-label={cartCount>0?"Abrir carrinho, "+cartCount+" itens":"Abrir carrinho"}><Icon name="bag" size={21}/>{cartCount>0&&<span className="unr-cart-counter">{cartCount>99?"99+":cartCount}</span>}</Link>
   </div>
  </div>
  {searchOpen&&<form className="unr-searchbar unr-container" action="/loja"><Icon name="search" size={19}/><input type="search" name="q" autoFocus placeholder="BUSQUE UMA ESTAMPA, CARRO OU CULTURA..." value={term} onChange={e=>setTerm(e.target.value)} aria-label="Buscar produtos"/><button type="submit">VER RESULTADOS <Icon name="diagonal" size={16}/></button></form>}
  </header>
 </>;
}
export function SiteFooter() {
 return <footer className="unr-footer"><div className="unr-container">
  <div className="unr-footer-top">
   <div><Brand invert/><p>Streetwear automotivo brasileiro.<br/>Curitiba / PR. SLOW OBSESSION™</p></div>
   <div><h3>EXPLORE</h3><Link href="/loja">Drop 001</Link><Link href="/#manifesto">Nossa história</Link><Link href="/#qualidade">Qualidade</Link></div>
   <div><h3>SUA CONTA</h3><a href="https://wp.unrush.com.br/my-account/">Minha conta</a><Link href="/carrinho">Carrinho</Link><Link href="/checkout">Checkout</Link></div>
   <div><h3>SUPORTE</h3><a href="https://wp.unrush.com.br/contact-us/">Ajuda e dúvidas</a><a href="https://wp.unrush.com.br/contato/">Contato</a><a href="https://wp.unrush.com.br/order-tracking/">Rastrear pedido</a><a href="https://wp.unrush.com.br/refund_returns/">Trocas e devoluções</a></div><div><h3>COMUNIDADE</h3><a href="https://instagram.com/unrushco" target="_blank" rel="noreferrer">Instagram @unrushco</a><Link href="/loja">Loja online</Link></div>
  </div>
  <div className="unr-footer-bottom"><span>© {new Date().getFullYear()} UNRUSH. TODOS OS DIREITOS RESERVADOS.</span><span>STATUS NÃO COMPRA RESPEITO. PAIXÃO, SIM.</span></div>
 </div></footer>;
}
function categoryFor(p:StoreProduct) {
 const n=p.name.toLowerCase();
 if(/skyline|lewis|verstappen|formula|honda/.test(n))return "pista";
 if(/orbital|chevette|uno|peugeot|nsx/.test(n))return "garagem";
 return "cultura";
}
export function ProductSpin({product,large=false,interactive=true}:{product:StoreProduct;large?:boolean;interactive?:boolean}) {
 const [reversed,setReversed]=useState(false),down=useRef<{x:number;y:number}|null>(null),dragged=useRef(false);
 const images=product.images||[],back=images[1]||images[0],front=images[0]||images[1],two=Boolean(images[1]);
 const pointerDown=(e:PointerEvent<HTMLDivElement>)=>{if(e.button===0){down.current={x:e.clientX,y:e.clientY};dragged.current=false}};
 const pointerUp=(e:PointerEvent<HTMLDivElement>)=>{if(!down.current)return;const dx=e.clientX-down.current.x,dy=e.clientY-down.current.y;down.current=null;if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.25){dragged.current=true;setReversed(v=>!v)}};
 const keyDown=(e:KeyboardEvent<HTMLDivElement>)=>{if(two&&(e.key==="Enter"||e.key===" ")){e.preventDefault();setReversed(v=>!v)}};
 return <div className={"unr-product-spin"+(large?" unr-product-spin--large":"")+(reversed?" is-reversed":"")}
  role={interactive&&two?"button":"img"} tabIndex={interactive&&two?0:undefined} aria-label={two?"Girar camiseta "+product.name+". Arraste lateralmente ou pressione Enter.":product.name}
  onPointerDown={pointerDown} onPointerUp={pointerUp} onPointerCancel={()=>{down.current=null;dragged.current=false}}
  onPointerEnter={e=>{if(e.pointerType==="mouse"&&two)setReversed(true)}}
  onPointerLeave={e=>{if(e.pointerType==="mouse"&&two)setReversed(false);down.current=null}}
  onClick={interactive?()=>{if(dragged.current){dragged.current=false;return}if(two)setReversed(v=>!v)}:e=>{if(dragged.current){e.preventDefault();e.stopPropagation();dragged.current=false}}} onKeyDown={interactive?keyDown:undefined}>
  <span className="unr-spin-stage"><span className="unr-spin-inner">
   <span className="unr-spin-face unr-spin-face--back">{back?<img src={large?back.src:(back.thumbnail||back.src)} srcSet={back.srcset||undefined} sizes={large?"(max-width:680px) 100vw,45vw":"(max-width:680px) 46vw,23vw"} alt={(back.alt||product.name)+" — costas"} loading="lazy" draggable={false}/>:<span className="unr-spin-placeholder">UNRUSH</span>}</span>
   {two&&<span className="unr-spin-face unr-spin-face--front"><img src={large?front.src:(front.thumbnail||front.src)} srcSet={front.srcset||undefined} sizes={large?"(max-width:680px) 100vw,45vw":"(max-width:680px) 46vw,23vw"} alt={(front.alt||product.name)+" — frente"} loading="lazy" draggable={false}/></span>}
  </span></span>
  {two&&<span className="unr-spin-hint"><Icon name="arrow" size={13}/>{large?"DESLIZE PARA GIRAR":"ARRASTE PARA GIRAR"}</span>}
  <span className="unr-spin-side">{two?(reversed?"FRENTE · 2/2":"COSTAS · 1/2"):"VISÃO ÚNICA"}</span>
 </div>;
}
export function ProductCard({product}:{product:StoreProduct;index?:number}) {
 const productUrl="/produto/"+product.slug;
 const image=product.images?.[0];
 const name=stripHtml(product.name.replace(/^Camiseta\s+/i,"").trim());
 return <article className="unr-product-card">
  <Link className="unr-product-card-link" href={productUrl} aria-label={"Ver produto "+name}>
   <div className="unr-product-image">
    {image?<img className="unr-product-card-photo" src={image.src} srcSet={image.srcset||undefined} sizes="(max-width:680px) 50vw, (max-width:1000px) 33vw, 25vw" alt={image.alt||name} loading="lazy"/>:<div className="unr-product-card-empty" aria-hidden="true">UNRUSH</div>}
   </div>
   <div className="unr-product-info">
    <h3 className="unr-product-name">{name}</h3>
    <strong className="unr-product-price">{formatPrice(product)}</strong>
   </div>
  </Link>
 </article>;
}
export function ProductGrid({products}:{products:StoreProduct[]}) {
 return <div className="unr-products-grid">{products.map((p,i)=><ProductCard key={p.id} product={p} index={i}/>)}</div>;
}
export function ShopCatalog({products,initialQuery="",showAll=false}:{products:StoreProduct[];initialQuery?:string;showAll?:boolean}) {
 const [category,setCategory]=useState("todos"),[limit,setLimit]=useState(8),[term,setTerm]=useState(initialQuery);
 const normalize=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
 const filtered=products.filter(p=>(category==="todos"||categoryFor(p)===category)&&normalize(stripHtml(p.name)).includes(normalize(term)));
 const visibleProducts=showAll?filtered:filtered.slice(0,limit);
 return <><div className="unr-filter-bar"><div className="unr-filter-chips" role="group" aria-label="Filtrar por inspiração">
  {([["todos","TODAS AS PEÇAS"],["garagem","GARAGEM"],["pista","PISTA"],["cultura","CULTURA DE RUA"]] as const).map(c=><button key={c[0]} type="button" className={"unr-chip"+(category===c[0]?" active":"")} onClick={()=>{setCategory(c[0]);setLimit(8)}} aria-pressed={category===c[0]}>{c[1]}</button>)}
 </div><span className="unr-resultcount">{String(filtered.length).padStart(2,"0")} PEÇAS</span></div>
 <div className="unr-searchbar unr-catalog-search"><Icon name="search" size={18}/><input type="search" placeholder="BUSCAR ESTAMPA, CARRO OU CULTURA..." value={term} onChange={e=>setTerm(e.target.value)}/></div>
 {filtered.length?<><div className="unr-products-grid">{visibleProducts.map((p,i)=><ProductCard key={p.id} product={p} index={i}/>)}</div>{!showAll&&<div className="unr-shop-actions">{filtered.length>limit?<button className="unr-button unr-button-dark" onClick={()=>setLimit(v=>v+8)}>VER MAIS PEÇAS <Icon name="plus" size={18}/></button>:<span className="unr-resultcount">FIM DO DROP — {filtered.length} PEÇAS</span>}</div>}</>:<div className="unr-state"><strong>NENHUMA PEÇA ENCONTRADA</strong><p>Tente outra busca ou explore todas as estampas.</p><button onClick={()=>{setTerm("");setCategory("todos")}}>LIMPAR FILTROS</button></div>}
 </>;
}