import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "UNRUSH — Slow Obsession™",
  description: "Streetwear automotivo brasileiro. Cultura, garagem e obsessão pelos detalhes.",
  alternates: { canonical: "https://unrush.com.br/start" },
  openGraph: {
    title: "UNRUSH — Slow Obsession™",
    description: "Carros nunca foram só carros. Streetwear automotivo brasileiro.",
    url: "https://unrush.com.br/start",
    siteName: "UNRUSH",
    type: "website",
    images: ["https://wp.unrush.com.br/wp-content/uploads/2026/09/Logotipo-oficial.png"]
  }
};

const SHOP = "https://unrush.lojavirtualnuvem.com.br/";
const WHATSAPP = "https://wa.me/5541996924232";
const INSTAGRAM = "https://instagram.com/unrushco";
const TIKTOK = "https://www.tiktok.com/@unrushco";

type StartProduct = { name: string; url: string; tag: string; image: string; price: string };

const START_PRODUCTS: StartProduct[] = [
  { name: "Camiseta Roda Orbital", url: "https://unrush.lojavirtualnuvem.com.br/produtos/camiseta-roda-orbital-1q0mo/", tag: "01 / WHEEL CULTURE", image: "https://dcdn-us.mitiendanube.com/stores/008/602/274/products/mkp-orbital-frente-95080490d7b3a8582e17965566301226-640-0.webp", price: "R$ 79,90" },
  { name: "Camiseta Peugeot Restomod", url: "https://unrush.lojavirtualnuvem.com.br/produtos/camiseta-peugeot-restomod-ids3k/", tag: "02 / RESTOMOD", image: "https://dcdn-us.mitiendanube.com/stores/008/602/274/products/mkp-peugeot-frente-c4dd805edebe530f1b17965565928620-640-0.webp", price: "R$ 79,90" },
  { name: "Camiseta Uno Turbo i.e. // Rocket Pocket", url: "https://unrush.lojavirtualnuvem.com.br/produtos/camiseta-uno-turbo-i-e-pressao-positiva-vd7w9/", tag: "03 / ROCKET POCKET", image: "https://dcdn-us.mitiendanube.com/stores/008/602/274/products/mkp-uno-verso-d0e5d83b737424268417965565562452-640-0.webp", price: "R$ 79,90" },
  { name: "Camiseta Max Verstappen P17 > P1", url: "https://unrush.lojavirtualnuvem.com.br/produtos/camiseta-max-verstappen-p17-p1-jrnk6/", tag: "04 / TRACK CULTURE", image: "https://dcdn-us.mitiendanube.com/stores/008/602/274/products/mkp-max-costas-20cc3828978f564e0f17965563344357-640-0.webp", price: "R$ 79,90" },
  { name: "Camiseta Anti Twingo Twingo Club", url: "https://unrush.lojavirtualnuvem.com.br/produtos/camiseta-anti-twingo-twingo-club-1yiti/", tag: "05 / STREET CULTURE", image: "https://dcdn-us.mitiendanube.com/stores/008/602/274/products/mkp-twingo-frente-d8c1dbf6390464ae5517965562393350-640-0.webp", price: "R$ 79,90" },
  { name: "Camiseta Nissan Skyline", url: "https://unrush.lojavirtualnuvem.com.br/produtos/camiseta-nissan-skyline-173m9/", tag: "06 / JDM ARCHIVE", image: "https://dcdn-us.mitiendanube.com/stores/008/602/274/products/mkp-skyline-frente-c857d384d33b79c04817965562038037-640-0.webp", price: "R$ 79,90" },
  { name: "Camiseta Chevette de Drift", url: "https://unrush.lojavirtualnuvem.com.br/produtos/camiseta-chevette-de-drift-18as0/", tag: "07 / BRAZILIAN GARAGE", image: "https://dcdn-us.mitiendanube.com/stores/008/602/274/products/chevette-frente-35d2a710b763069e6117965561743051-640-0.webp", price: "R$ 79,90" },
  { name: "Camiseta Lewis 44 — Akira Inspired", url: "https://unrush.lojavirtualnuvem.com.br/produtos/camiseta-lewis-44-akira-inspired-x1oy5/", tag: "08 / FORMULA CULTURE", image: "https://dcdn-us.mitiendanube.com/stores/008/602/274/products/mkp-lewis-frente-0acad1481cde75f49517965561396103-640-0.webp", price: "R$ 79,90" }
];

export default async function StartPage() {
  const productImages = await Promise.all(START_PRODUCTS.map((product) => getProductImage(product.url)));
  return (
    <main className="unr-start">
      <div className="unr-start-topline">
        <span>CURITIBA / BRASIL</span><span>SLOW OBSESSION™</span><span>EST. IN THE GARAGE</span>
      </div>
      <header className="unr-start-header">
        <a className="unr-start-wordmark" href="/start" aria-label="UNRUSH início"><span>un</span>RUSH<sup>®</sup></a>
        <nav aria-label="Links principais">
          <a href="#manifesto">MANIFESTO</a>
          <a href="#drop">O DROP</a>
          <a href="#contact">CONTATO</a>
        </nav>
        <a className="unr-start-shop-link" href={SHOP} target="_blank" rel="noopener noreferrer">SHOP ONLINE <span>↗</span></a>
      </header>

      <section className="unr-start-hero" aria-labelledby="start-title">
        <div className="unr-start-hero-copy">
          <p className="unr-start-kicker"><i/> AUTOMOTIVE CULTURE / STREETWEAR</p>
          <h1 id="start-title">CARROS<br/>NUNCA FORAM<br/><em>SÓ</em> CARROS<span>.</span></h1>
          <p className="unr-start-intro">Não é sobre chegar primeiro. É sobre tudo que acontece no caminho — na garagem, na rua e em cada detalhe.</p>
          <div className="unr-start-actions">
            <a className="unr-start-button" href={SHOP} target="_blank" rel="noopener noreferrer">EXPLORE A LOJA <b>↗</b></a>
            <a className="unr-start-textlink" href="#manifesto">CONHEÇA A UNRUSH ↓</a>
          </div>
          <div className="unr-start-index"><span>UNRUSH® / 2026</span><span>01 — SLOW OBSESSION™</span></div>
        </div>
        <div className="unr-start-hero-image">
          <img src="https://wp.unrush.com.br/wp-content/uploads/2023/09/9a875e90-af5e-43e7-ab29-0f1cc72a945a-819x1024.png" alt="Ensaio editorial UNRUSH — cultura automotiva" fetchPriority="high"/>
          <span className="unr-start-image-label">GARAGE FILES / ARCHIVE 001</span>
          <span className="unr-start-image-number">UN<span>/</span>001</span>
        </div>
      </section>

      <div className="unr-start-marquee" aria-hidden="true"><div>SLOW OBSESSION™　✳　GARAGE FILES　✳　COMMUNITY OVER STATUS　✳　CURITIBA — BR　✳　SLOW OBSESSION™　✳　GARAGE FILES　✳　COMMUNITY OVER STATUS　✳　CURITIBA — BR　✳</div></div>

      <section className="unr-start-drop" id="drop">
        <div className="unr-start-section-head">
          <div><p className="unr-start-eyebrow">01 / THE COLLECTION</p><h2>DROP <em>001.</em></h2></div>
          <p>Peças que carregam referências, histórias e máquinas que fazem parte da cultura. O catálogo completo e a compra acontecem na nossa loja oficial.</p>
        </div>
        <div className="unr-start-products">
          {START_PRODUCTS.map((product) => (
            <a className="unr-start-product" href={product.url} target="_blank" rel="noopener noreferrer" key={product.url}>
              <div className="unr-start-product-art">
                <img className="unr-start-product-image" src={product.image} alt={product.name} loading="lazy" decoding="async" />
              </div>
              <div className="unr-start-product-info"><h3>{product.name}</h3><p>{product.price} <span>COMPRAR ↗</span></p></div>
            </a>
          ))}
        </div>
        <div className="unr-start-drop-footer"><span>DROP 001 / GARAGE FILES</span><a href={SHOP} target="_blank" rel="noopener noreferrer">VER CATÁLOGO COMPLETO ↗</a></div>
        <p className="unr-start-note">Produtos e preços consultados na loja oficial em 08/12/2026. Estoque, tamanhos e condições podem mudar; confirme na página do produto. Checkout e pedidos são processados pela Nuvemshop.</p>
      </section>

      <section className="unr-start-manifesto" id="manifesto">
        <div className="unr-start-manifesto-image"><img src="https://wp.unrush.com.br/wp-content/uploads/2023/09/0a610f0d-5ba5-4973-9cb7-0db4d88284d2-819x1024.png" alt="Arquivo visual UNRUSH" loading="lazy"/><span>ARCHIVE / 002</span></div>
        <div className="unr-start-manifesto-copy"><p className="unr-start-eyebrow">02 / O QUE NOS MOVE</p><h2>SLOW<br/><em>OBSESSION.</em><span>✳</span></h2><p className="unr-start-lead">Carros nunca foram só carros.</p><p>São projetos construídos aos poucos, noites na garagem, encontros, histórias e detalhes que só quem vive essa cultura entende.</p><p>A UNRUSH nasceu para vestir essa obsessão. Sem pressa, sem pose e sem a necessidade de impressionar ninguém.</p></div>
      </section>

      <section className="unr-start-community" id="contact">
        <p className="unr-start-eyebrow">03 / KEEP IN TOUCH</p><h2>A GARAGEM<br/><em>ESTÁ ABERTA.</em></h2>
        <p>Acompanhe os próximos capítulos, fale com a gente ou encontre sua próxima peça.</p>
        <div className="unr-start-socials">
          <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer"><span>INSTAGRAM</span><b>@unrushco ↗</b></a>
          <a href={TIKTOK} target="_blank" rel="noopener noreferrer"><span>TIKTOK</span><b>@unrushco ↗</b></a>
          <a href={WHATSAPP} target="_blank" rel="noopener noreferrer"><span>WHATSAPP</span><b>FALE COM A UNRUSH ↗</b></a>
        </div>
      </section>
      <footer className="unr-start-footer"><a className="unr-start-wordmark" href="/start"><span>un</span>RUSH<sup>®</sup></a><p>STREETWEAR AUTOMOTIVO BRASILEIRO<br/>SLOW OBSESSION™ / CURITIBA — PR</p><a href={SHOP} target="_blank" rel="noopener noreferrer">LOJA OFICIAL ↗</a><small>© {new Date().getFullYear()} UNRUSH. TODOS OS DIREITOS RESERVADOS.</small></footer>
      <a className="unr-start-whatsapp" href={WHATSAPP} target="_blank" rel="noopener noreferrer" aria-label="Falar com a UNRUSH pelo WhatsApp">WHATSAPP <span>↗</span></a>
    </main>
  );
}
