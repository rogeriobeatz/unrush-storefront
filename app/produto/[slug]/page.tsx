import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {getProductBySlug,getProducts,formatPrice,stripHtml} from "@/lib/woocommerce";
import {SiteHeader,SiteFooter,ProductGrid} from "@/components/storefront-shared";
import ProductPurchase from "@/components/product-purchase";
import ProductGallery from "@/components/product-gallery";

export const revalidate=60;
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const {slug}=await params,product=await getProductBySlug(slug);
 if(!product)return {title:"Peça não encontrada — UNRUSH"};
 return {title:stripHtml(product.name)+" — UNRUSH",description:stripHtml(product.short_description||product.description).slice(0,155),openGraph:{images:product.images?.[0]?.src?[product.images[0].src]:[]}};
}
export default async function ProductPage({params}:{params:Promise<{slug:string}>}) {
 const {slug}=await params;
 const [product,allProducts]=await Promise.all([getProductBySlug(slug),getProducts()]);
 if(!product)notFound();
 const name=stripHtml(product.name.replace(/^Camiseta\\s+/i,"").trim());
 const rawDescription=product.short_description||product.description||"";
 const description=stripHtml(rawDescription).replace(/\\s+/g," ").trim();
 const related=allProducts.filter(p=>p.id!==product.id&&p.categories?.some(c=>product.categories?.some(pc=>pc.id===c.id))).slice(0,4);
 const price=Number(product.prices?.price||0)>0?formatPrice(product):"PREÇO INDISPONÍVEL";
 return <div id="unrush-storefront"><SiteHeader/><main id="conteudo" className="unr-product-page">
  <section className="unr-pdp-hero"><div className="unr-container">
   <div className="unr-pdp-grid">
    <div className="unr-pdp-visual"><ProductGallery images={product.images||[]} name={name}/></div>
    <section className="unr-pdp-info" aria-labelledby="product-title">
     <h1 id="product-title">{name}</h1>
     <div className="unr-pdp-price-row"><strong>{price}</strong></div>
     {description&&<p className="unr-pdp-intro">{description}</p>}
     {Number(product.prices?.price||0)>0?<ProductPurchase product={product}/>:<div className="unr-state"><strong>INDISPONÍVEL</strong><p>Esta peça está sem preço ou configuração de compra.</p></div>}
    </section>
   </div>
  </div></section>
  {related.length>0&&<section className="unr-product-related"><div className="unr-container"><div className="unr-pdp-related-head"><h2>VOCÊ TAMBÉM PODE GOSTAR</h2></div><ProductGrid products={related}/></div></section>}
 </main><SiteFooter/></div>;
}
