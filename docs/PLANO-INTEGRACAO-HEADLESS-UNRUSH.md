# UNRUSH — Plano de integração headless e retirada segura da loja duplicada

**Atualizado em:** 06/12/2026  
**Estado geral:** EM EXECUÇÃO — produção preservada  
**Repositório:** https://github.com/rogeriobeatz/unrush-storefront  
**Branch:** `ux/product-card-and-pdp-cleanup`  
**PR de trabalho:** https://github.com/rogeriobeatz/unrush-storefront/pull/2  
**Storefront público:** https://unrush.com.br  
**Backend WooCommerce:** https://wp.unrush.com.br

## Objetivo e arquitetura-alvo

- `unrush.com.br` é a única interface pública de catálogo, produto, carrinho e checkout.
- `wp.unrush.com.br` permanece como backend WooCommerce: administração, Store API, uploads, pedidos e processamento comercial.
- Next.js funciona como BFF para operações de carrinho/checkout. O navegador não recebe chaves administrativas nem conversa diretamente com endpoints privados.
- WooCommerce continua calculando preço, impostos, descontos, frete, disponibilidade comercial, pedido e status de pagamento.
- A sessão headless usa Cart-Token protegido por cookie HttpOnly, Secure e SameSite no domínio do storefront.
- Nenhuma alteração de DNS, exclusão de páginas operacionais ou troca de gateway faz parte do corte inicial.

## Regras de segurança e operação

1. Não testar adição, alteração, remoção ou pagamento na sessão real de produção. Provisionar staging isolado e usar sandbox dos gateways.
2. Não remover as páginas que o WooCommerce ainda referencia nas opções internas. Redirecionar URLs públicas depois de o fluxo substituto estar pronto.
3. Preservar `/wp-admin`, `/wp-login.php`, `/wp-json/*`, `/wc-api/*`, callbacks/IPN/webhooks de pagamento, `wp-cron.php`, endpoints de pedido e mídia.
4. Não redirecionar conta, rastreio, suporte ou políticas enquanto não houver destino equivalente testado.
5. Camisetas são produzidas sob demanda: não usar `is_in_stock` como bloqueio ou promessa de estoque.
6. Marcar tarefa como concluída somente com evidência: commit, teste, URL ou resposta da API. Build verde não comprova compra real.
7. Cart-Token não autentica a conta do cliente. Login/Minha conta é uma integração separada.

## Inventário confirmado do WordPress

| Página | ID | Situação / decisão |
|---|---:|---|
| `/shop/` | 10 | Página oficial da loja, definida em `woocommerce_shop_page_id`. Manter até o redirecionamento do backend estar ativo; não apagar. |
| `/cart/` | 2182 | Página oficial do carrinho, definida em `woocommerce_cart_page_id`. Manter enquanto o checkout headless não estiver validado. |
| `/checkout/` | 2183 | Página oficial do checkout, definida em `woocommerce_checkout_page_id`. Manter até validar pagamentos e retorno. |
| `/my-account/` | 2184 | Conta ativa. Manter; não há autenticação headless. |
| `/wishlist/` | 2186 | Página ligada ao plugin YITH Wishlist. Não apagar até decidir se a função será mantida. |
| `/home/` | 2392 | Página definida como homepage do WordPress. Redirecionar a raiz pública do subdomínio depois de publicar a regra protegida; manter como fallback até lá. |
| `/contact-us/` | 34 | Ajuda/FAQ referenciada no storefront. Manter. |
| `/contato/` | 31 | Contato referenciado no storefront. Manter. |
| `/order-tracking/` | 35 | Rastreio referenciado no storefront. Manter. |
| `/sobre/` | 33 | Conteúdo institucional; manter até migrar e revisar links/SEO. |

**Configuração confirmada:** Shop page ID 10; Cart page ID 2182; Checkout page ID 2183; front page ID 2392; `show_on_front=page`; base pública de produtos do WooCommerce é `/product/{slug}/`.

## Plano de execução

### Fase 0 — Diagnóstico e contenção

- [x] Confirmar repositório, branch, PR #2 e HEAD de trabalho `64da8bb4df1bdf10a4f84551ebdf7c184dbb85b5`.
- [x] Confirmar que a PR #2 ainda está aberta e não incorporada.
- [x] Confirmar acesso de leitura ao WordPress por REST API e WP-CLI, apesar de a checagem de metadados do WPVibe não responder normalmente.
- [x] Inventariar páginas públicas e IDs.
- [x] Confirmar quais páginas estão vinculadas às opções de loja, carrinho e checkout do WooCommerce.
- [x] Confirmar plugins comerciais ativos: WooCommerce, Mercado Pago, Melhor Envio, Shipping Simulator e Campos Checkout Brasileiro.
- [x] Confirmar o permalink legado de produto `/product/{slug}/`.
- [x] Decidir não excluir páginas, desativar plugins, alterar gateways ou redirecionar carrinho/checkout antes da substituição.
- [ ] Confirmar/provisionar staging WooCommerce isolado, com banco e mídia separados e e-mails reais desativados.
- [ ] Configurar credenciais de sandbox do Mercado Pago no staging.

### Fase 1 — Rotas legadas do domínio público

- [x] Adicionar redirects permanentes do storefront `/shop → /loja`, `/product/:slug → /produto/:slug` e `/cart → /carrinho`.
- [x] Manter `/my-account/*` encaminhado temporariamente ao WooCommerce existente, sem simular login headless.
- [x] CI da branch passou: instalação, auditoria, lint, testes, typecheck e build; [ ] confirmar respostas HTTP 308 no preview Vercel.
- [ ] Confirmar canonical, sitemap e Search Console após o preview.
- [ ] Aplicar no backend WordPress redirects de `/`, `/shop/` e `/product/{slug}/` para o domínio principal, preservando as rotas técnicas listadas nas regras de segurança.
- [ ] Validar cada redirect no staging/preview antes de publicar no backend.

### Fase 2 — BFF e carrinho headless

- [ ] Implementar `GET /api/cart` e iniciar/recuperar Cart-Token sem expô-lo ao JavaScript.
- [ ] Implementar `POST /api/cart/add-item` com ID do produto pai, quantidade e atributos da variação no formato Store API.
- [ ] Implementar atualização de quantidade, remoção e cupons.
- [ ] Validar atributo global `pa_tamanho` e atributos personalizados `Tamanho` com casos reais do catálogo.
- [ ] Construir carrinho React com estados vazio, carregando, erro, sessão expirada e alteração em andamento.
- [ ] Validar persistência após reload, nova aba e expiração de sessão.
- [ ] Validar prevenção de double-submit e mensagens para erros 400/401/403/409/5xx.
- [ ] Confirmar preço, desconto, totais e dados de item vindos do WooCommerce, sem cálculo duplicado em React.

### Fase 3 — Endereço e frete

- [ ] Implementar atualização de endereço por CEP e dados brasileiros requeridos.
- [ ] Obter cotações do WooCommerce/integrações ativas; não reproduzir cálculo de frete no Next.js.
- [ ] Validar Melhor Envio e Shipping Simulator em conjunto; identificar quais métodos são legados antes de desativar qualquer um.
- [ ] Selecionar método de entrega e confirmar que o total retornado pelo WooCommerce foi atualizado.
- [ ] Testar CEP inválido, endereço incompleto, ausência de cotação e mudança de endereço após cotação.

### Fase 4 — Checkout e pagamento headless

- [ ] Confirmar compatibilidade do Mercado Pago com o endpoint Store API Checkout, e não apenas com WooCommerce Blocks.
- [ ] Mapear campos obrigatórios do checkout brasileiro (CPF/CNPJ, telefone, endereço e campos dos plugins).
- [ ] Implementar checkout server-mediated sem expor credenciais administrativas.
- [ ] Testar cada método habilitado separadamente: Pix, cartão, boleto, Mercado Parcelado e Checkout Pro, conforme suporte real do plugin.
- [ ] Validar `expected_total`, criação do pedido, redirecionamento/retorno, webhook/IPN, status aprovado/pendente/rejeitado/cancelado, e-mail e estorno.
- [ ] Validar retorno à loja sem duplicar pedido ou pagamento.

### Fase 5 — Redirects do backend e retirada das páginas duplicadas

- [ ] Publicar regras WP somente depois do staging e backup confirmado.
- [ ] Redirecionar a raiz pública de `wp.unrush.com.br` para `https://unrush.com.br/`.
- [ ] Redirecionar `/shop/` para `https://unrush.com.br/loja`.
- [ ] Redirecionar `/product/{slug}/` para `https://unrush.com.br/produto/{slug}`.
- [ ] Após validação do carrinho headless, redirecionar `/cart/` para `https://unrush.com.br/carrinho`.
- [ ] Após validação do checkout/pagamentos, redirecionar `/checkout/` para `https://unrush.com.br/checkout`.
- [ ] Preservar `/my-account/`, endpoints de pedido, callbacks, Store API, REST API, administração e mídia até existir substituto específico.
- [ ] Só então retirar páginas públicas realmente sem uso. Não excluir páginas técnicas ainda atribuídas ao WooCommerce.
- [ ] Não remover wishlist, páginas de suporte ou conteúdo institucional sem decisão de produto e destino equivalente.

### Fase 6 — Aceite e operação

- [ ] Executar testes automatizados de variação, carrinho, rotas e contratos de API.
- [ ] Executar QA manual em 360, 390, 768, 1024 e 1440 px; teclado, foco, leitores de tela e reduced motion.
- [ ] Validar SEO, redirecionamentos, canonical e páginas indexáveis.
- [ ] Adicionar monitoramento para add-to-cart, falhas Cart-Token, frete, checkout, gateway, webhook, redirects e latência.
- [ ] Confirmar backup e rollback antes da publicação.
- [ ] Merge somente com CI verde e todos os testes transacionais aprovados.
- [ ] Deploy de produção somente após aprovação e verificação pós-deploy.

## Estado desta execução — 06/12/2026

**Concluído neste lote**
- Auditoria de leitura do WordPress e do repositório concluída.
- Inventário das páginas e opções WooCommerce concluído.
- Rotas legadas do storefront configuradas no código; CI passou no commit `f8f6b9d378d7d09650fc7213f7203fd57254e39e`; falta preview para confirmar os redirects HTTP.
- As páginas operacionais do WooCommerce foram preservadas.

**Não feito (intencionalmente)**
- Nenhuma página foi excluída ou colocada em rascunho.
- Nenhum plugin foi instalado/desativado/atualizado.
- Nenhuma opção comercial, pagamento, frete ou produto foi alterada.
- Nenhum pedido/pagamento de produção foi criado.
- Nenhuma regra de redirect no backend foi publicada.
- Nenhuma alteração de DNS ou deploy de produção foi feita.

**Bloqueio atual:** staging WooCommerce separado + credenciais de sandbox para validar sessão, frete e pagamentos. O WordPress conectado consultado é produção; não usar como ambiente de teste transacional.

## Log de alterações

| Data | Alteração | Evidência | Estado |
|---|---|---|---|
| 06/12/2026 | Inventário WordPress | REST `/wp/v2/pages`; WP-CLI opções WooCommerce e plugins; `/product/{slug}/` observado na Store API | Validado |
| 06/12/2026 | Redirects legados no storefront | `next.config.ts`; GitHub Actions run `47728306560` (lint, testes, typecheck e build) | CI aprovado; preview HTTP pendente |
| 06/12/2026 | Exclusão de páginas | Não realizada; páginas estão vinculadas a WooCommerce, suporte ou plugin | Preservadas por segurança |
