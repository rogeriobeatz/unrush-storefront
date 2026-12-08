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

export default function StartPage() {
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
        <a className="unr-start-drop-card" href={SHOP} target="_blank" rel="noopener noreferrer">
          <div className="unr-start-drop-art"><span>UNRUSH®</span><strong>GARAGE<br/><i>FILES.</i></strong><small>DROP 001 / 2026</small></div>
          <div className="unr-start-drop-copy"><div><span>AVAILABLE NOW / OFFICIAL STORE</span><h3>ENCONTRE SUA PEÇA.</h3><p>Explore estampas, tamanhos e disponibilidade diretamente na loja UNRUSH.</p></div><b>IR PARA A LOJA <i>↗</i></b></div>
        </a>
        <p className="unr-start-note">Checkout, pagamentos, estoque e pedidos são processados pela loja oficial UNRUSH na Nuvemshop.</p>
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
