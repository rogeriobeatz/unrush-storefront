# UNRUSH — Auditoria técnica integrada e plano de resolução

**Auditoria:** 2026-12-04  
**Escopo:** `wp.unrush.com.br` (WordPress/WooCommerce/Admin) e `unrush.com.br` (Next.js/Vercel), incluindo integração, GitHub e fluxo de compra.  
**Modo da auditoria:** leitura. Nenhum plugin, configuração comercial, produto, pedido, DNS, pagamento ou deploy de produção foi alterado.  
**Objetivo:** atingir operação de e-commerce verificável de ponta a ponta, com backend administrável, painel previsível, catálogo consistente, compra testada e storefront estável.

> Este documento é a fonte de retomada mais recente. Os documentos anteriores `docs/PLANO-ACAO-RECUPERACAO-UNRUSH.md` e `docs/ECOMMERCE-LAUNCH-CHECKLIST.md` contêm premissas antigas sobre o domínio raiz, rotas do WordPress e estoque. Trate-os como histórico até serem revisados. Não execute suas instruções de DNS/checkout sem conferir este documento.

---

## 1. Resumo executivo

A arquitetura escolhida é válida: **Next.js/Vercel na frente, WooCommerce como sistema de registro de produtos e operação comercial, WordPress isolado em `wp.unrush.com.br`**. Não há evidência nesta auditoria de que seja necessário migrar de plataforma ou comprar mais infraestrutura para resolver os problemas atuais.

O problema é de estabilização e qualidade, não de falta de uma stack nova.

### Estado geral

| Área | Estado observado | Prioridade |
|---|---|---:|
| Domínios e separação frontend/backend | Configuração coerente; frontend e API respondem | P2 — manter |
| Store API / leitura do catálogo | Responde; 9 produtos listados | P1 |
| Produtos e atributos de tamanho | Mistura atributo global e personalizado | P1 |
| Regra de venda sob demanda | Negócio confirmado pelo proprietário; código de `main` ainda bloqueia por estoque | P0 |
| Carrinho e checkout | Redirecionamentos implementados; compra real não testada | P0 |
| Frete | Zona Brasil com 5 métodos Melhor Envio marcados como legado; coexistem plugins de frete | P1 |
| Pagamentos | 5 métodos Mercado Pago habilitados via API; nenhum pagamento de teste executado | P0 |
| WordPress core | Checksums oficiais verificados, sem divergências | P2 |
| WordPress Admin | 23 plugins instalados, 16 ativos; painel visual e operação administrativa não auditados por completo | P1 |
| Storefront em produção | Publicado, mas ainda usa experiência anterior à PR #2 | P1 |
| GitHub CI | Quebrado no passo de lint em `main` e na PR #2 | P0 |
| Preview Vercel | Há preview READY, mas está um commit atrás do HEAD atual da PR | P1 |
| Performance / acessibilidade | Homepage WP 89/96; homepage Next 100/96 (Lighthouse mobile de laboratório) | P1/P2 |

**Decisão técnica:** congelar mudanças comerciais e de infraestrutura. Primeiro corrigir a qualidade do código e a consistência da integração; depois fazer testes de compra/frete/pagamento em ambiente de teste; somente então promover a experiência nova.

## 2. Arquitetura atual confirmada

```
Cliente
  |
  v
https://unrush.com.br
Next.js / Vercel
  |-- catálogo e páginas de produto
  |-- navegação /loja, /produto/:slug
  |-- /carrinho -> redireciona para WooCommerce
  |-- /checkout -> redireciona para WooCommerce
  |
  | NEXT_PUBLIC_WC_URL=https://wp.unrush.com.br
  v
https://wp.unrush.com.br
WordPress 7.1.5 / PHP 8.3.37
WooCommerce 11.3.1
  |-- Store API: leitura de catálogo
  |-- carrinho e sessão comercial
  |-- frete / Melhor Envio
  |-- Mercado Pago
  |-- pedidos e contas de clientes
```

### Domínios e Vercel

- `unrush.com.br` responde HTTP 200 e entrega HTML de Next.js (rotas e assets `/_next` confirmados).
- `www.unrush.com.br` está verificado no projeto Vercel e redireciona para o domínio raiz com HTTP 308.
- `wp.unrush.com.br` responde WordPress e a Store API; é o backend configurado no storefront.
- O projeto Vercel `unrush-storefront` está ligado a `rogeriobeatz/unrush-storefront`.
- A variável `NEXT_PUBLIC_WC_URL` está definida como `https://wp.unrush.com.br` em preview, production e development; não foi encontrado outro env var listado. Nenhum segredo foi lido ou exposto.
- Não alterar DNS como parte desta recuperação: a separação atual é correta e já está operando.

### Estado de publicação em 2026-12-04

| Ambiente | Commit / branch | Estado |
|---|---|---|
| Vercel production | `main` — `b8833ff57f7df0cd8abbb1eb3b50152a17d1db98` | READY |
| GitHub PR #2 | `ux/product-card-and-pdp-cleanup` — `7a5143c5af0ea7fa1accdc67041acd0c53390ee4` | Aberta, não merged |
| Preview encontrado | `a4d7343febbec97f651e1395d5071b7978a9d546` | READY, porém anterior ao HEAD atual da PR |

A página pública ainda mostra os cards e a PDP antigos. O código simplificado da PR #2 não está em produção.

**Limite operacional registrado:** uma tentativa manual de novo deploy foi bloqueada pela API Vercel com HTTP 402, limite diário `api-deployments-free-per-day`. Não repetir deploy manual nem aumentar plano como primeira resposta. O código e os testes podem ser trabalhados localmente/CI primeiro; reavaliar Vercel após o gate de qualidade ficar verde.

## 3. Backend WordPress / WooCommerce

### 3.1 Base técnica e integridade

- WordPress: **7.1.5**.
- PHP informado pelo site: **8.3.37**.
- WooCommerce: **11.3.1**.
- Tema ativo: **Zanna Child 1.0**; tema pai Zanna 1.1.3 está instalado.
- O inventário de templates do tema filho não encontrou `single.php`, `page.php`, `archive.php`, `404.php` e `search.php` dentro de `Zanna Child`; como o tema pai Zanna está instalado, isso pode ser herança normal do template hierarchy. Não criar templates por suposição: confirmar os arquivos no pai e testar páginas/arquivos antes de alterar o tema.
- `wp core verify-checksums`: aprovado; 3.338 arquivos verificados, nenhum mismatch, ausente ou arquivo inesperado.
- Moeda WooCommerce: `BRL`.
- IDs configurados nas opções do WooCommerce: carrinho 2182 e checkout 2183.
- A zona de frete Brasil existe (id 2); zona de fallback para regiões não cobertas (id 0) também existe.

A verificação de checksums cobre arquivos do core WordPress. Não substitui auditoria de segurança dos plugins, tema, permissões, contas, backups ou configurações.

### 3.2 Plugins instalados

**23 plugins instalados; 16 ativos.**

Ativos:
- Campos Checkout Brasileiro para WooCommerce 5.2.6
- Elementor 4.4.2 e Elementor Pro 4.3.0
- Envato Market 2.0.14
- Jetpack 16.4
- Kitify 1.2.2
- LiteSpeed Cache 7.9.4
- Melhor Envio 3.0.8
- Mercado Pago 8.10.4
- Nova Ajax Product Filters 1.0.2
- Shipping Simulator for WooCommerce 3.0.6
- Variation Swatches 2.6.2
- Vibe AI / WPVibe 1.24.3
- WooCommerce 11.3.1
- YITH WooCommerce Wishlist 4.21.1
- Zanna Core 1.0.1

Atualizações disponíveis na leitura feita:
- Mercado Pago 8.10.4 → 8.11.0 (ativo)
- WPVibe 1.24.3 → 1.25.0 (ativo)
- Smart Manager 9.2.0 → 9.3.0 (inativo)

Não atualizar em lote. Primeiro inventariar dependências, compatibilidade com WooCommerce 11.3.1, backups e rollback; depois atualizar um plugin por vez em staging.

### 3.3 Frete — risco de coexistência / legado

Na zona Brasil (id 2) existem cinco métodos ativos identificados como **Melhor Envio (Legado)**:
- Correios PAC
- Correios SEDEX
- Jadlog Package
- LATAM Cargo éFácil
- Loggi Express

Ao mesmo tempo, estão ativos o plugin Melhor Envio 3.0.8 e o plugin Shipping Simulator for WooCommerce 3.0.6, além dos campos de checkout brasileiro.

Configuração lida do simulador:
- calculadora de frete no carrinho: ativada;
- mostrar custo antes de inserir endereço: ativado (não exige endereço primeiro);
- inserção automática do simulador nas páginas de produto: desativada;
- exigir variação antes de simular: ativado;
- preencher endereço a partir da cotação: ativado;
- opção de atualização do endereço: valor 1 (a opção descrita é atualizar apenas o endereço de envio);
- modo de debug: desativado.

**Leitura técnica:** coexistência pode ser intencional, mas os métodos explicitamente marcados como “Legado” merecem revisão. Não desativar nenhum método antes de comparar cotações reais, custo, prazo, cobertura e criação de etiqueta. Precisamos decidir qual plugin é a fonte de cotação e qual fornece apenas UI/checkout.

### 3.4 Pagamento

A API WooCommerce lista cinco métodos Mercado Pago habilitados e sem indicação de configuração pendente:
- Checkout Transparente — cartão de crédito
- Checkout Transparente — Pix
- Checkout Transparente — boleto
- Mercado Parcelado
- Checkout Pro

Isso comprova que os métodos estão habilitados na configuração retornada; **não comprova** credenciais válidas no momento, autorização, captura, webhook, conciliação, estorno, emails ou retorno de checkout. Fazer bateria de testes em sandbox/test mode antes de qualquer pedido real.

### 3.5 Catálogo e tamanhos

A Store API respondeu e listou **9 produtos**, todos do tipo variável, compráveis e com preço de R$ 79,90 na leitura feita.

O catálogo não está normalizado:
- Honda NSX usa atributo global `Tamanho` com taxonomy `pa_tamanho`.
- Os outros oito produtos retornam atributo personalizado `Tamanho` com `taxonomy=null`.

Exemplo confirmado:
- NSX id 2558: variações P/M/G/GG com IDs 2564/2563/2561/2562 (ordem da API não é a ordem visual).
- Roda Orbital id 2480: atributo personalizado e variações P/M/G/GG com IDs 2524–2527.

Todos os 9 retornam `is_purchasable=true`. Para NSX, o REST de produto e variações mostrou `manage_stock=false`; isso é coerente com a produção sob demanda informada pelo proprietário. Não usar `is_in_stock` como bloqueio comercial. Confirmar a configuração de todas as outras variações no endpoint administrativo antes de uma migração de atributos.

**Direção recomendada:** migrar gradualmente todos os produtos para o mesmo atributo global WooCommerce `pa_tamanho`, usando termos padronizados (P, M, G, GG e, quando modelagem estiver confirmada, tamanhos estendidos). Preservar IDs dos produtos e recriar/associar variações de forma controlada, sem perder relações nem histórico. Fazer backup/export antes da migração.

O frontend não deve inventar tamanho nem medida. A grade global P/M/G/GG atualmente exibida no branch da PR é a tabela Zimm confirmada em contexto, mas sua aplicação a todos os blanks/produtos precisa ser confirmada; G1/G2/G3 não têm medidas validadas.

### 3.6 Administração não auditada integralmente

Ainda não foram verificados visualmente e funcionalmente:
- fluxo de criação/edição/publicação de produto pelo painel;
- gestão de variações em lote;
- edição de pedidos, reembolso e mudança de status;
- emails transacionais e entregabilidade;
- usuários/roles, contas administrativas e MFA;
- política de backup e teste real de restauração;
- atualização segura de plugins/tema/core;
- registros de erro PHP/WooCommerce e cron/agendamentos;
- páginas de políticas, contato, privacidade, trocas e devoluções;
- configurações fiscais/nota fiscal (não presumir integração fiscal existente).

Estes pontos permanecem **PENDENTES**, não aprovados.

## 4. Storefront Next.js

### 4.1 O que já funciona em produção

- Homepage Next.js responde HTTP 200.
- `/loja` responde HTTP 200 e carrega nove produtos.
- Página individual do Honda NSX responde HTTP 200.
- Carrinho e checkout do Next.js respondem com redirect 307 para o backend WooCommerce.
- A Store API é consultada no servidor Next.js via `NEXT_PUBLIC_WC_URL` e cache/revalidação de 60 segundos.

### 4.2 O que está desatualizado na produção

O HTML público de `unrush.com.br` ainda contém a experiência anterior à PR #2:
- texto de instrução para arrastar/girar camisetas;
- labels de categoria/drop nos cards;
- CTAs redundantes em cada card;
- catálogo e apresentação antigos.

A PR #2 simplifica cards e PDP, mas ainda não foi integrada. Seu preview READY está um commit atrás do HEAD atual.

### 4.3 Problemas de código identificados

- `main/components/product-purchase.tsx` ainda usa `!product.is_in_stock` como bloqueio. Isso conflita com a operação sob demanda informada pelo proprietário.
- O branch da PR #2 remove o bloqueio por estoque, mas tem regexes duplamente escapados em normalização de strings. Exemplos encontrados em `components/product-purchase.tsx` e `app/produto/[slug]/page.tsx`: `/\\s+/g` e `/^Camiseta\\s+/i`. Revisar para regex literal de whitespace `/\s+/g` e `/^Camiseta\s+/i`.
- O branch da PR tenta preservar o formato global e personalizado dos atributos de tamanho; isso é paliativo para a estrutura atual. A correção definitiva é normalizar os dados no WooCommerce e depois simplificar o frontend.
- O código envia `add-to-cart`, `variation_id`, `quantity` e atributo para `https://wp.unrush.com.br/cart/`. Ainda falta provar que a sessão WooCommerce recebe o produto e que a variação chega corretamente em navegador.
- README afirma que a compra continua via página individual de produto WooCommerce, mas o código atual faz handoff direto para `/cart/`; documentação e código precisam ter a mesma descrição.
- O cartão de produto no branch simplificado está mais limpo, mas precisa de verificação visual em 360, 390, 768, 1024 e 1440 px.
- Não existe suite automatizada de testes de integração de catálogo, seleção de variação, carrinho e rotas.

## 5. GitHub / CI / Vercel

### 5.1 CI está quebrado em main e na PR

Workflow `.github/workflows/quality.yml`:
1. checkout: passou;
2. setup Node 22: passou;
3. npm install: passou;
4. lint: falhou;
5. build: foi pulado.

Causa exata nos logs de 2026-12-02: ESLint 9.39.5 procura `eslint.config.js|mjs|cjs`, mas o repositório não contém esse arquivo. O pipeline falha antes de compilar. O mesmo erro ocorre em `main` e na PR #2.

O log de instalação também reportou **2 vulnerabilidades no grafo de dependências (1 moderate, 1 high)**. A auditoria detalhada via `npm audit` ainda precisa identificar pacotes, cadeia e correção sem breaking changes.

O repositório não tinha `package-lock.json` no tree auditado; o workflow usa `npm install`, não `npm ci`. Isso deixa a instalação menos reprodutível.

A Vercel reporta Node 26.x no projeto; o CI usa Node 22. Padronizar em Node 22 LTS em ambas as plataformas e documentar essa escolha.

### 5.2 Governança

- Branch `main` está sem proteção e sem required status checks.
- CI não é condição obrigatória para merge.
- PR #2 está aberta e mergeable, mas não foi merged.
- A produção continua no commit `b8833ff`.
- Não fazer merge da PR #2 antes de corrigir regexes, lint, build, teste de sessão/carrinho e revisão mobile/desktop.
- Não alterar o plano Vercel nem pagar por aumento de limite antes de eliminar os problemas que podem ser resolvidos sem deploy.

## 6. Performance, acessibilidade e SEO

Lighthouse mobile (laboratório, sem dados de campo suficientes no CrUX):

| URL | Performance | Acessibilidade | Boas práticas | SEO | LCP |
|---|---:|---:|---:|---:|---:|
| `wp.unrush.com.br/` | 89 | 96 | 100 | 100 | 3,5 s |
| `unrush.com.br/` | 100 | 96 | 100 | 100 | 1,0 s |

Issues comuns de acessibilidade:
- contraste insuficiente em pelo menos alguns elementos;
- label visível não corresponde ao accessible name em pelo menos alguns controles.

Oportunidades indicadas:
- backend WP: CSS não utilizado (~15 KiB), JS não utilizado (~20 KiB), minificação (~2 KiB);
- storefront Next: JS não utilizado (~40 KiB).

Os números são de laboratório e variam. Usar como baseline, não como SLO definitivo. Repetir testes depois das correções, idealmente com métricas de usuários reais quando houver volume suficiente.

## 7. Plano técnico de resolução

### P0 — Bloqueadores de compra e qualidade (primeiro lote)

- [x] Corrigir o CI: configuração flat do ESLint 9 compatível com Next.js 15 presente no branch da PR; lint validado sem erros.
- [x] Criar e versionar `package-lock.json`; lock sincronizado com o override `postcss@8.5.34`; CI usa `npm ci`.
- [x] Auditoria executada no grafo atual: `npm audit --audit-level=high` retornou **0 vulnerabilidades**. O lockfile atualizado mantém `postcss@8.5.34`; nenhuma atualização forçada foi usada.
- [x] Node 22 confirmado nos dois lados: workflow GitHub usa `node-version: 22`, `package.json` restringe `>=22 <23` e Vercel reporta `nodeVersion: 22.x`.
- [x] Regexes da branch atual revisados: normalização usa `/\\s+/g` e remoção do prefixo usa `/^Camiseta\\s+/i` em JavaScript/TypeScript, sem dupla barra literal no padrão.
- [x] Fluxo da PDP não consulta `is_in_stock`: bloqueia somente produto não comprável ou produto variável sem variação válida; camisetas sob demanda não dependem de estoque.
- [x] Mapeamento extraído para helper testável e coberto por 5 testes. Store API real confirmou NSX `2558` com `pa_tamanho` (P=`2564`) e Orbital `2480` com atributo personalizado (P=`2524`).
- [ ] Testar em ambiente de teste: adicionar ao carrinho, quantidade, remover, sessão entre subdomínios, CEP/frete, checkout, Pix, cartão, boleto, status de pagamento, retorno e criação do pedido. Nenhum pedido ou pagamento real.
- [x] Rotas do storefront confirmadas no código para redirecionar ao WooCommerce `/cart/` e `/checkout/`; páginas de backend correspondentes já foram identificadas na auditoria. A sessão real do carrinho continua pendente de staging.

**Saída obrigatória do P0:** CI verde (lint + typecheck + build), variação correta no carrinho e trilha de checkout comprovada em sandbox.

### Estado de execução do F0 — 2026-12-04

**F0 de código e qualidade: VALIDADO no branch da PR #2.** O commit validado é `64da8bb4df1bdf10a4f84551ebdf7c184dbb85b5`; o workflow GitHub Actions `47344980648` terminou com sucesso em todas as etapas.

| Gate | Resultado | Evidência |
|---|---|---|
| Instalação reprodutível | PASSOU | `npm ci` |
| Segurança de dependências | PASSOU | `npm audit --audit-level=high`: 0 vulnerabilidades |
| ESLint | PASSOU | `npm run lint`: 0 erros; permanecem avisos de `<img>` e aviso de módulo da configuração ESLint |
| Testes de variação | PASSOU | `npm test`: 5 testes, 5 aprovados, 0 falhas |
| TypeScript | PASSOU | `npm run typecheck` |
| Build | PASSOU | `npm run build`, Next.js 15.5.29; rotas /, /loja, /produto/[slug], /carrinho e /checkout geradas |
| Node | PASSOU | Vercel `22.x`, workflow Node 22, `engines >=22 <23` |

**Correções implementadas no branch da PR #2:**
- Lockfile atualizado para refletir o override de PostCSS; workflow trocado de `npm install` para `npm ci`, com cache npm e auditoria explícita.
- Pipeline passou a executar lint, testes nativos Node, typecheck e build.
- Fechamento incorreto de um componente `Link` corrigido e navegação interna da dock para a home convertida para `next/link`.
- Lógica de tamanho e URL de carrinho extraída para `lib/variation-selection.js`; fluxo de compra não usa estoque como bloqueio.
- Testes exercitam os atributos global e personalizado com IDs reais observados na Store API, ordenação de tamanhos, produto variável sem variação e produto simples.

**F0 transacional: BLOQUEADO / NÃO VALIDADO.** A Store API permite validar os dados e os URLs de variação, mas não prova que a sessão anônima do WooCommerce recebe o item, conserva a variação entre subdomínios, recalcula frete e conclui pagamento. Não foi demonstrado nesta execução um ambiente isolado de staging com credenciais Mercado Pago de teste. Como `wp.unrush.com.br` é o backend de produção, não foi criado pedido, não foi iniciado pagamento e não foi feita alteração de configuração comercial. Não marcar o F0 global como 100% até executar o teste transacional completo em staging/sandbox.

**Próximo gate obrigatório:** provisionar ou confirmar staging WordPress/WooCommerce separado da produção, habilitar credenciais de teste do Mercado Pago nesse ambiente e executar adicionar/alterar/remover item, sessão e cookies, CEP/frete, checkout, Pix/cartão/boleto, webhook, status do pedido, email e estorno. Depois, repetir no preview Vercel do commit atual; só então avaliar merge/publicação.

### P1 — Normalização do backend e painel administrativo

- [ ] Criar export/backup de produtos e variações antes de tocar atributos.
- [ ] Normalizar o atributo de tamanho de todos os produtos para `pa_tamanho`.
- [ ] Validar grade e medidas por blank/modelagem; não aplicar automaticamente a tabela Zimm a produtos de outro fornecedor.
- [ ] Validar `manage_stock=false`/backorders e política de produção sob demanda para todos os produtos e variações, mantendo a lógica sem estoque.
- [ ] Mapear métodos legados Melhor Envio versus integração atual; testar cotações e etiquetagem; decidir quais métodos devem continuar ativos.
- [ ] Confirmar se o Shipping Simulator é necessário e como o endereço do cliente é atualizado; testar CEP e carrinho.
- [ ] Atualizar Mercado Pago e WPVibe apenas após backup, staging e teste de compatibilidade.
- [ ] Revisar painel para operações diárias: criar produto, duplicar, alterar preço, subir imagens, editar tamanhos, gerenciar pedidos, reembolso, status, emails e suporte.
- [ ] Revisar contas/roles, MFA, backups e procedimento de restauração.
- [ ] Revisar políticas, contato, identidade empresarial, privacidade, trocas/devoluções e prazos publicados.

### P1 — Storefront e experiência de compra

- [ ] Finalizar PR #2 em branch e gerar preview após o CI ficar verde.
- [ ] Verificar home, catálogo, produto variável, produto sem preço e produto sem imagem.
- [ ] Verificar cards e PDP em resoluções 360/390/768/1024/1440.
- [ ] Verificar navegação por teclado, leitores de tela, contraste e reduced motion.
- [ ] Corrigir rotas, links de rodapé, conta, rastreamento, contato e políticas.
- [ ] Confirmar consistência de imagem frente/costas, alt text, título, preço, descrição, tamanho e guia.
- [ ] Confirmar acessibilidade de busca, menu mobile e seletor de tamanho.

### P2 — Performance, SEO, confiabilidade e operação

- [ ] Reduzir CSS/JS não utilizados, priorizar LCP e verificar imagens responsivas.
- [ ] Rever cache do LiteSpeed no backend e cache de 60 s da Store API; invalidar cache depois de atualizar catálogo.
- [ ] Validar sitemap, robots, canonical, Open Graph, dados estruturados e rotas de produto.
- [ ] Configurar monitoramento de uptime, erros de frontend/API e falhas de checkout.
- [ ] Monitorar emails transacionais, webhooks de pagamento e atualização de status de pedido.
- [ ] Documentar processo de manutenção e rollback mensal.

### P3 — Melhorias depois de estabilidade

- [ ] Avaliar analytics/consentimento e funil de conversão.
- [ ] Melhorar busca, filtros e merchandising usando dados de catálogo.
- [ ] Avaliar migração de plataforma somente se custos/limitações operacionais do WooCommerce forem comprovados.
- [ ] Avaliar expansão de automações administrativas após o painel estar previsível.

## 8. Critérios para declarar “100% pronto”

Não usar “100%” como promessa abstrata. Marcar como concluído somente quando todos estes gates tiverem evidência:

1. **Backend/Admin:** core íntegro, plugins atualizados com compatibilidade, backups com teste de restore, produtos/variações normalizados, operação de pedidos/emails e configuração administrativa documentada.
2. **Catálogo:** todos os produtos publicados têm preço, imagens, descrição, atributo global, variações válidas, peso/dimensões e política sob demanda corretos.
3. **Compra:** cada tamanho selecionado entra no carrinho como a variação correta; frete, pagamento, webhooks, pedidos, emails, retorno e estorno foram testados em ambiente seguro.
4. **Storefront:** todas as rotas e links funcionam; desktop/mobile revisados; acessibilidade e SEO sem erros críticos.
5. **Qualidade:** CI verde em PR e main, proteção de branch ativa, dependências auditadas e build reprodutível.
6. **Operação:** monitoramento, backup/restore, rollback e instruções de manutenção testados.

## 9. Estado de retomada — próximo passo exato

**F0 de código/qualidade está validado no branch da PR #2. Não fazer merge nem publicar ainda.**

1. Confirmar um ambiente WordPress/WooCommerce de staging separado de `wp.unrush.com.br` e credenciais de teste Mercado Pago.
2. Executar QA transacional completo nesse ambiente, incluindo cookies/sessão cross-subdomain, variação real, quantidade, remoção, CEP/frete, checkout, Pix/cartão/boleto, webhook, pedido, emails e estorno.
3. Gerar/usar preview Vercel apenas após confirmar limite/custo disponível e validar responsividade/acessibilidade em 360/390/768/1024/1440 px.
4. Atualizar este documento com evidências do teste transacional. Só então liberar merge da PR #2 e deploy de produção.
5. Depois, avançar para P1: normalização de atributos, frete e revisão completa do painel administrativo.

### Referências de código / ambiente

- Repo: https://github.com/rogeriobeatz/unrush-storefront
- Produção: https://unrush.com.br
- Backend: https://wp.unrush.com.br
- PR #2: https://github.com/rogeriobeatz/unrush-storefront/pull/2
- Preview Vercel existente (um commit atrás do HEAD da PR): https://unrush-storefront-fia0a47up-rogeriobeatz-1040s-projects.vercel.app
- Production commit: `b8833ff57f7df0cd8abbb1eb3b50152a17d1db98`
- PR #2 HEAD validado no F0: `64da8bb4df1bdf10a4f84551ebdf7c184dbb85b5`
- Preview commit existente: `a4d7343febbec97f651e1395d5071b7978a9d546`

## 10. Log de auditoria

| Data | Evidência | Resultado |
|---|---|---|
| 2026-12-04 | HTTP público do domínio raiz e rotas /loja, /produto, /carrinho, /checkout | Next.js ativo; rotas públicas respondem; carrinho/checkout devolvem redirect 307 |
| 2026-12-04 | Vercel project/domains/env/deployments | domínio verificado; backend URL correta; production ainda em main |
| 2026-12-04 | Store API e WooCommerce REST | 9 produtos variáveis, R$ 79,90, atributos globais/personalizados misturados |
| 2026-12-04 | WP-CLI plugin list/theme list/core verify-checksums | 23 plugins, 16 ativos; checksums WordPress aprovados |
| 2026-12-04 | WooCommerce REST shipping zones/methods | Brasil com cinco métodos Melhor Envio marcados como legado |
| 2026-12-04 | WooCommerce REST payment gateways | cinco métodos Mercado Pago habilitados, sem configuração pendente reportada |
| 2026-12-04 | Lighthouse mobile homepage | WP 89/96/100/100; Next 100/96/100/100 |
| 2026-12-04 | GitHub Actions main + PR #2 | lint falha por falta de eslint.config.* sob ESLint 9; build foi pulado |
| 2026-12-04 | PR #2 commit `64da8bb4df1bdf10a4f84551ebdf7c184dbb85b5` / GitHub Actions `47344980648` | npm ci, npm audit (0 vulnerabilidades), lint, 5 testes, typecheck e build aprovados |
| 2026-12-04 | Vercel deployment history | preview READY anterior ao último commit; production no main |

**Disciplina de execução:** atualizar este documento após cada lote. Cada tarefa deve ter estado Pendente, Em execução, Bloqueada ou Validada, com commit e evidência. Nunca marcar algo como validado apenas porque o código foi alterado ou o build compilou.
