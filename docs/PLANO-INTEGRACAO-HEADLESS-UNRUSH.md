# UNRUSH — Plano de integração headless e retirada segura da loja duplicada

**Atualizado em:** 06/12/2026 — execução headless  
**Estado geral:** CARRINHO E CHECKOUT HEADLESS IMPLEMENTADOS NO FRONTEND; integração WordPress/pagamento em validação  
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
- A decisão arquitetural está tomada: Next.js será a única loja pública; WooCommerce permanece como motor comercial e administrativo.
- Os redirects e a retirada da navegação duplicada fazem parte do corte. Páginas técnicas do WooCommerce podem continuar existindo internamente.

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

- [x] Confirmar repositório, branch, PR #2 e HEAD de trabalho `3eaace5835a9549555a57739bc9af8fcea88a415`.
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
- [x] CI da branch passou: instalação, auditoria, lint, testes, typecheck e build (run `47728734431`).
- [x] Preview Vercel READY no commit `1e78e3bb3296453dcec2e207f1afbca6f8c7fd0f`.
- [x] Confirmar destinos dos aliases no preview: `/shop` resolveu para `/loja`; `/product/camiseta-honda-nsx` resolveu para `/produto/camiseta-honda-nsx`.
- [x] Confirmar que `/cart` e `/my-account/` ainda chegam ao WooCommerce por redirect temporário; `/carrinho` e `/checkout` permanecem no checkout clássico.
- [ ] Capturar os códigos HTTP da primeira resposta (308 nos aliases permanentes) sem seguir o redirect automaticamente.
- [ ] Confirmar canonical, sitemap e Search Console após o preview.
- [ ] Aplicar no backend WordPress redirects de `/`, `/shop/` e `/product/{slug}/` para o domínio principal, preservando as rotas técnicas listadas nas regras de segurança.
- [ ] Validar cada redirect no staging/preview antes de publicar no backend.

### Fase 2 — BFF e carrinho headless

- [x] Implementar `GET /api/cart` e iniciar/recuperar Cart-Token sem expô-lo ao JavaScript.
- [x] Implementar `POST /api/cart` com ações validadas para add-item, update-item, remove-item e cupons.
- [x] Guardar Cart-Token em cookie `Secure`, `HttpOnly`, `SameSite=Lax`, path `/`, por até 30 dias.
- [x] Desabilitar cache no BFF e rejeitar origem cross-site.
- [x] Sanitizar a resposta do WooCommerce e não devolver endereços/e-mail do cliente ao frontend no endpoint de carrinho.
- [x] Criar testes para atributos `pa_tamanho`, `Tamanho`, ações de mutação, quantidade inválida e sanitização de dados.
- [x] CI completo passou no run `47728734431` (10 testes, lint, audit, typecheck e build).
- [x] Validar `GET /api/cart` no preview: HTTP 200, payload de carrinho vazio e cookie HttpOnly/Secure/SameSite emitido.
- [x] Alinhar validade do cookie com a claim `exp` do Cart-Token Woo (no preview, Max-Age de 172800s/48h); recusar JWT malformado/expirado.
- [x] Confirmar `NEXT_PUBLIC_WC_URL=https://wp.unrush.com.br` nas variáveis de ambiente de preview, production e development.
- [x] Comparar payloads com produtos reais: NSX 2558 usa `pa_tamanho` com slugs minúsculos; Orbital 2480 usa atributo personalizado `Tamanho` com valores maiúsculos.
- [ ] Testar persistência com o mesmo cookie em requisições sucessivas, reload e nova aba; o fetcher Vercel atual não mantém cookies entre chamadas.
- [ ] Testar mutations contra um staging isolado; nenhum POST de carrinho foi enviado à loja real.
- [x] Integrar PDP: a seleção de tamanho envia o ID do produto pai e o atributo escolhido ao BFF, não mais a URL clássica.
- [x] Construir carrinho React com estados vazio, carregando e erro; item, tamanho, preço, quantidade e subtotal.
- [x] Implementar atualização de quantidade, remoção e aplicar/remover cupom.
- [x] Mostrar contador de itens no header e sincronizar atualizações entre PDP/carrinho.
- [x] Validar ações, limitar quantidades e manter preços/totais sob autoridade do WooCommerce.
- [x] Aplicar no-store, verificação same-origin e Cart-Token HttpOnly/Secure/SameSite.
- [ ] Testar persistência de sessão em navegador com reload, nova aba e sessões isoladas.
- [ ] Executar mutations de carrinho em ambiente isolado WooCommerce.

### Fase 3 — Endereço e frete

- [x] Construir formulário brasileiro com CPF/CNPJ, telefone, CEP, rua, número, bairro, complemento, cidade e estado.
- [x] Implementar atualização de billing/shipping address via Store API.
- [x] Implementar seleção de frete por package_id/rate_id via Store API.
- [x] Mostrar as cotações retornadas pelo WooCommerce sem recalcular frete no frontend.
- [x] Separar CPF/CNPJ como campo do pedido e número/bairro como campos de endereço.
- [x] Inspecionar código ativo de Melhor Envio, Shipping Simulator e Campos Checkout Brasileiro; registrar a superfície de integração.
- [x] Confirmar versões ativas: Melhor Envio 3.0.8; Shipping Simulator 3.0.6; Campos Checkout Brasileiro 5.2.6.
- [x] Confirmar estaticamente que o Melhor Envio registra `WC_Shipping_Method` e calcula com CEP de origem/destino e itens do carrinho.
- [x] Confirmar estaticamente que o Shipping Simulator injeta calculadora visual via scripts/admin-ajax em páginas clássicas e adiciona filtros/hooks de cálculo de frete.
- [x] Confirmar que o código de campos brasileiros contempla checkout Blocks via APIs do WooCommerce, e que Melhor Envio evita registrar campos duplicados quando detecta o plugin Link Nacional.
- [ ] Obter cotações do WooCommerce/integrações ativas com um carrinho real em staging; não reproduzir cálculo de frete no Next.js.
- [ ] Validar Melhor Envio e Shipping Simulator em conjunto; identificar quais métodos são legados antes de desativar qualquer um.
- [ ] Selecionar método de entrega e confirmar que o total retornado pelo WooCommerce foi atualizado.
- [ ] Testar CEP inválido, endereço incompleto, ausência de cotação e mudança de endereço após cotação.

### Fase 4 — Checkout e pagamento headless

- [x] Inspecionar código do Mercado Pago 8.11.0: registra métodos de pagamento para WooCommerce Blocks, scripts de gateway e callbacks AJAX próprios para 3DS.
- [x] Implementar BFF GET/POST do checkout, usando o Cart-Token do mesmo carrinho.
- [x] Inicializar a sessão do carrinho antes do GET /checkout e encaminhar o token retornado na mesma requisição, evitando 401 na primeira visita.
- [x] Criar tela React de entrega/pagamento e restringir a primeira integração ao Checkout Pro quando disponível.
- [x] Substituir expected_total pelo total mais recente do carrinho lido no servidor.
- [x] Validar CPF e CNPJ (inclusive formato alfanumérico) e limitar namespaces de extensões permitidos.
- [x] Bloquear POST de pagamento até WC_CHECKOUT_MODE corresponder ao ambiente: sandbox no preview e live em produção. A variável não está configurada; o pagamento segue bloqueado.
- [x] Versionar a ponte PHP em wordpress/unrush-headless-checkout-fields.php para registrar CPF/CNPJ como campo do pedido e número/bairro como campos de endereço.
- [ ] Aplicar a ponte PHP no WordPress; WPVibe atingiu o limite diário antes de confirmar gravação/inclusão no draft theme.
- [ ] Confirmar compatibilidade real do Mercado Pago Store API Checkout Pro em ambiente de teste.
- [ ] Configurar o gateway no sandbox e WC_CHECKOUT_MODE=sandbox apenas no Preview.
- [ ] Validar retorno à loja, webhooks/IPN, status aprovado/pendente/rejeitado/cancelado, e-mail e estorno.

### Fase 5 — Redirects do backend e retirada das páginas duplicadas

- [x] Preparar no tema filho de rascunho regras WP para raiz, loja e produto, sem ativar em produção.
- [x] Excluir do escopo dos redirects as rotas de administração, REST, AJAX, cron, preview e callbacks `wc-api`/`wc-ajax`.
- [x] Carregar o arquivo de redirects pelo `functions.php` do tema de rascunho.
- [x] Conferir que o preview do tema carrega raiz, carrinho, checkout e conta sem erro fatal.
- [ ] Publicar regras WP somente depois do staging, backup confirmado, revisão do preview completo e aprovação de ativação.
- [ ] Redirecionar a raiz pública de `wp.unrush.com.br` para `https://unrush.com.br/`.
- [ ] Redirecionar `/shop/` para `https://unrush.com.br/loja`.
- [ ] Redirecionar `/product/{slug}/` para `https://unrush.com.br/produto/{slug}`.
- [ ] Depois de testar sessão e carrinho, redirecionar /cart/ para https://unrush.com.br/carrinho.
- [ ] Depois de testar pagamento e confirmação, redirecionar /checkout/ e os endpoints de retorno para o domínio principal.
- [ ] Preservar wc-api, callbacks, webhooks/IPN, REST/Store API e endpoints de pedido usados pelos gateways.
- [ ] Preservar `/my-account/`, endpoints de pedido, callbacks, Store API, REST API, administração e mídia até existir substituto específico.
- [ ] Só então retirar páginas públicas realmente sem uso. Não excluir páginas técnicas ainda atribuídas ao WooCommerce.
- [ ] Não remover wishlist, páginas de suporte ou conteúdo institucional sem decisão de produto e destino equivalente.

### Fase 6 — Aceite e operação

- [x] Executar testes automatizados de variação, carrinho, checkout, endereços e validação fiscal; CI anterior aprovado no run 47732177401.
- [ ] Confirmar o CI do ajuste mais recente de Cart-Token no run 47732397961.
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
- Rotas `/shop` e `/product/:slug` configuradas e destinos conferidos no preview; `/cart` e `/my-account` continuam encaminhando ao Woo clássico.
- CI completo aprovado no run `47730027836`: 13 testes passaram, lint/audit/typecheck/build verdes.
- Preview Vercel READY no commit `3eaace5835a9549555a57739bc9af8fcea88a415`.
- `GET /api/cart` verificado no preview; Cart-Token é persistido em cookie HttpOnly/Secure/SameSite, com Max-Age alinhado à expiração do token; a resposta não repassa endereço/e-mail do cliente.
- BFF de carrinho implementado para leitura e mutations, mas não conectado aos botões da PDP nem ativado no fluxo de compra.
- Variável `NEXT_PUBLIC_WC_URL` confirmada com `https://wp.unrush.com.br` em todos os ambientes Vercel.
- Contratos de atributos reais confirmados para NSX e Orbital.
- Integrações analisadas estaticamente: Mercado Pago Blocks/3DS; Melhor Envio como `WC_Shipping_Method`; Shipping Simulator com calculadora visual clássica e hooks de frete; Campos Checkout Brasileiro com suporte declarado a Blocks.
- As páginas operacionais do WooCommerce foram preservadas.

**Não feito (intencionalmente)**
- Nenhuma página foi excluída ou colocada em rascunho.
- O arquivo `unrush-headless-redirects.php` foi preparado e incluído somente no tema de rascunho `zanna-child-wpvibe-draft`; não está ativo na produção.
- O preview do tema WPVibe carregou raiz, carrinho, checkout e conta sem erro fatal; o próprio parâmetro de preview desativa os redirects para permitir inspeção.
- Nenhum plugin foi instalado/desativado/atualizado.
- Nenhuma opção comercial, pagamento, frete ou produto foi alterada.
- Nenhum pedido/pagamento de produção foi criado.
- Nenhuma regra de redirect no backend foi publicada.
- Nenhuma alteração de DNS ou deploy de produção foi feita.

**Bloqueio atual:** staging WooCommerce separado + credenciais de sandbox para validar mutations, persistência de sessão, CEP/frete e pagamentos. A conta WPVibe lista apenas `wp.unrush.com.br` e `unrush.com.br` como os ambientes UNRUSH conectados; ambos são produção e não podem ser usados para mutations. A inspeção estática de plugins não substitui testes runtime. A ferramenta de fetch Vercel segue redirects same-origin e não mantém cookie entre chamadas, então a persistência real do Cart-Token segue pendente. A ferramenta de fetch Vercel segue redirects same-origin, então o destino foi conferido, mas o código inicial 308 ainda precisa de captura sem seguir o redirect.

## Log de alterações

| Data | Alteração | Evidência | Estado |
|---|---|---|---|
| 06/12/2026 | Inventário WordPress | REST `/wp/v2/pages`; WP-CLI opções WooCommerce e plugins; `/product/{slug}/` observado na Store API | Validado |
| 06/12/2026 | Redirects legados no storefront | `next.config.ts`; preview Vercel READY; aliases `/shop` e `/product/:slug` resolvidos para os destinos esperados | Destinos validados; código 308 bruto pendente |
| 06/12/2026 | Exclusão de páginas | Não realizada; páginas estão vinculadas a WooCommerce, suporte ou plugin | Preservadas por segurança |
| 06/12/2026 | Redirects WordPress | `unrush-headless-redirects.php` + include em `functions.php` no draft `zanna-child-wpvibe-draft`; preview renderiza sem fatal | Preparado em rascunho; publicação pendente |

| 06/12/2026 | BFF do carrinho | `app/api/cart/route.ts`, `lib/store-api-cart.js`, `lib/cart-token.js`, testes de contrato/token; CI run `47730027836` (13 testes) e preview GET 200 + cookie Max-Age 48h seguro | Implementado e build/teste validados; mutações/persistência aguardam staging |

| 06/12/2026 | Inspeção de integrações comerciais | WPVibe read-only: Mercado Pago 8.11.0, Melhor Envio 3.0.8, Shipping Simulator 3.0.6 e Campos Checkout Brasileiro 5.2.6; fontes de plugin revisadas | Compatibilidade técnica parcial identificada; runtime em staging pendente |
