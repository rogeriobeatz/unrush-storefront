# UNRUSH Storefront — Plano de recuperação e qualidade

**Status:** em execução  
**Branch de trabalho:** `chore/unrush-recovery-plan`  
**Base auditada:** `main` — commit `191b578eff65820f59c133ebfbd6dddcda1536a9`  
**Projeto Vercel:** `unrush-storefront`  
**Domínio verificado no projeto Vercel:** `unrush.com.br`

## Objetivo

Transformar a loja em uma experiência de e-commerce confiável, consistente em desktop e mobile, com navegação e compra testadas. Não considerar uma tarefa concluída apenas porque o código foi alterado.

## Princípios de execução

1. **Não alterar produção diretamente.** Trabalhar em branch, gerar preview e validar antes de integrar em `main`.
2. **Não usar WPVibe para tarefas de frontend.** O catálogo atual é consultado diretamente pelo servidor Next.js via WooCommerce Store API. Alterações em React, CSS, rotas e build não precisam consumir chamadas WPVibe.
3. **Evitar chamadas administrativas repetidas.** Fazer auditorias agrupadas, manter documentação e usar GitHub/Vercel para código, commits, builds e deploys.
4. **Uma fonte de verdade.** WooCommerce continua sendo a origem de produtos, variações, preços e estoque enquanto a migração de plataforma não for aprovada.
5. **Sem falsa conclusão.** Cada item fica como Pendente, Em execução, Validado ou Bloqueado. Se não houve teste real, não marcar como validado.
6. **Preservar dados e credenciais.** Não expor chaves, não alterar estoque/preços/pedidos reais durante testes e não publicar mudanças de checkout sem validação.

## Diagnóstico inicial confirmado no código

- A home chama `getProducts()` em `app/page.tsx` e entrega os produtos ao componente `HomePage`.
- `ShopCatalog` em `components/storefront-shared.tsx` inicia com `limit = 8` e renderiza `filtered.slice(0, limit)`. O restante depende do botão "Ver mais peças". Isso contradiz o requisito de mostrar o catálogo completo na home.
- O CSS usa quatro colunas em telas maiores. Em telas pequenas, a área de "Ver detalhes" sobre a foto é ocultada; o CTA inferior permanece como a principal ação visível do card.
- A aplicação pública `unrush-storefront.vercel.app` está servindo o build Next.js. Na auditoria HTTP, a home retornou 8 cards (4 colunas no desktop); o ID `2474` estava excluído. As 8 rotas de produto presentes na home responderam HTTP 200. O card de imagem, porém, aninhava um elemento com `role=button` dentro de um `Link`, criando semântica interativa concorrente. A branch remove essa concorrência apenas no card: a imagem continua permitindo arrastar para girar, enquanto o Link controla a navegação. A validação por clique real no navegador ainda é necessária.
- `getProducts()` consulta a WooCommerce Store API diretamente, com cache/revalidação de 60 segundos. Essa consulta não passa pelo WPVibe.
- A consulta atual usa `per_page=50` e aplica ordenação manual por IDs favoritos. A API pública retornou 9 produtos; o ID `2474` é a Camiseta Max Verstappen, publicável e em estoque, mas estava sendo excluída por uma lista fixa. Como o requisito é exibir todos os produtos, a exclusão foi removida nesta branch.
- `/carrinho` e `/checkout` redirecionam para rotas antigas do WordPress (`/cart-2/` e `/checkout-2/`). O fluxo comercial ainda depende do WooCommerce/WordPress.
- O componente de compra adiciona o produto ao carrinho legado do WooCommerce. Não alterar esse fluxo sem testar variações, estoque, carrinho, checkout, frete e pagamento.
- O projeto Vercel tem deploy de produção READY associado ao repositório GitHub. Embora `unrush.com.br` apareça verificado no projeto, o DNS público resolve para IPs da Hostinger (`147.79.72.31` e `147.79.79.166`) e a resposta do domínio usa servidor `hcdn`, PHP 8.3.37 e WordPress 7.1.5. Portanto, `unrush.com.br` ainda não está servindo a aplicação Next.js. A home WordPress `/` não contém cards de produto no HTML; direciona para `/shop/`, que contém 9 cards. As 9 páginas de produto WordPress responderam HTTP 200. O endereço `unrush-storefront.vercel.app` serve o Next.js separadamente. Não alterar DNS antes de planejar o corte e validar checkout.

## Bloqueio obrigatório antes de trocar o domínio

A troca de `unrush.com.br` para Vercel **não pode ser feita agora**. O frontend Next.js ainda usa o WordPress no domínio raiz como backend:

- `lib/woocommerce.ts` define `NEXT_PUBLIC_WC_URL` com fallback para `https://unrush.com.br` e consulta `/wp-json/wc/store/v1/products`.
- `app/carrinho/page.tsx` redireciona para `https://unrush.com.br/cart-2/`.
- `app/checkout/page.tsx` redireciona para `https://unrush.com.br/checkout-2/`.

Se o DNS do domínio raiz for apontado diretamente para a Vercel, essas chamadas passarão a atingir o frontend e não o WordPress; catálogo, carrinho e checkout podem quebrar.

**Pré-requisito do corte:** manter o WordPress/WooCommerce em um host separado (por exemplo, `wp.unrush.com.br`), validar REST API/Store API, configurar `NEXT_PUBLIC_WC_URL` para esse host, atualizar os destinos de carrinho/checkout e testar cookies/sessão, frete, pagamento e retorno do pedido. O subdomínio definitivo e a estratégia de checkout ainda precisam ser aprovados. Não fazer alteração de DNS antes disso.

## Plano por fases

### Fase 0 — Segurança e controle de mudanças
- [x] Criar branch isolada para recuperação.
- [x] Registrar este plano no repositório.
- [x] Manter mudanças fora de `main` até revisão.
- [x] Gerar preview de Vercel para o primeiro lote; build passou.

### Fase 1 — Home e descoberta de produtos (prioridade máxima)
- [x] Implementar exibição de todos os produtos elegíveis na home, sem recolhimento; build passou, falta QA visual autenticado.
- [x] Remover a exclusão fixa do produto ID `2474`, conforme pedido de exibir todos os produtos.
- [ ] Confirmar se a ordem manual por IDs favoritos é intencional; documentar a regra ou removê-la.
- [x] Implementar três CTAs visíveis em cada card, sem simular adição ao carrinho antes da seleção de variação.
- [x] Corrigir semântica concorrente entre o controle de giro e o link da imagem; [ ] ainda testar clique real em navegador.
- [ ] Testar slugs válidos, produto indisponível e produto inexistente.
- [ ] Validar grid, CTAs, legibilidade e espaçamento em desktop e mobile.

### Fase 2 — Página de produto
- [ ] Validar imagens, galeria e troca de imagens.
- [x] Exigir seleção explícita de tamanho para produtos variáveis; [ ] validar combinações e estoque por variação.
- [ ] Validar preço e estado de estoque.
- [ ] Garantir que a âncora de compra funcione a partir dos cards.
- [ ] Validar botão de adicionar ao carrinho sem adicionar uma variação errada por padrão.

### Fase 3 — Carrinho, checkout e logística
- [ ] Mapear a dependência atual de WordPress/WooCommerce.
- [ ] Testar adicionar, remover e atualizar quantidade.
- [ ] Testar frete por CEP, Pix/cartão, confirmação do pedido e páginas de retorno.
- [ ] Verificar mensagens de erro, indisponibilidade e abandono.
- [ ] Não migrar ou substituir o checkout até haver equivalência funcional comprovada.

### Fase 4 — Conteúdo, confiança e conformidade
- [ ] Revisar contato, identificação empresarial e políticas.
- [ ] Revisar tabela de medidas, prazos, trocas e devoluções.
- [ ] Revisar links de rodapé, conta e suporte.
- [ ] Revisar LGPD, newsletter e consentimentos, se existentes.

### Fase 5 — Performance, SEO e observabilidade
- [ ] Medir Core Web Vitals e peso das imagens.
- [ ] Validar metadados, sitemap, robots e dados estruturados.
- [ ] Tratar falhas da Store API com mensagens claras e logs sem dados sensíveis.
- [ ] Definir monitoramento de erros de rota e falhas no checkout.

### Fase 6 — Decisão de plataforma
- [ ] Comparar custo total e operação de WooCommerce atual versus Medusa/Saleor/Shopify.
- [ ] Validar provedores brasileiros de Pix/cartão, frete, emissão fiscal e integrações.
- [ ] Só aprovar migração depois de prova de conceito funcional e plano de reversão.

## Critérios obrigatórios de aceite

Uma alteração só pode ser marcada como **Validada** quando:

- O build de produção termina sem erro.
- A preview foi aberta e verificada em desktop e mobile.
- Links e rotas relevantes foram clicados/testados.
- O fluxo afetado foi testado até o próximo passo real (por exemplo, card → produto; produto → carrinho).
- Não houve regressão nas áreas adjacentes.
- A alteração foi comparada com o pedido original.

## Política de chamadas e custos

- Não chamar WPVibe para mudanças de layout, React, CSS, rotas do Next.js, build ou deploy.
- Usar GitHub para leitura e versionamento de código.
- Usar Vercel para preview, build e logs.
- Usar WooCommerce Store API somente para dados públicos de catálogo; aproveitar cache de 60 segundos e evitar chamadas repetidas na mesma execução.
- Reservar WPVibe para operações administrativas WordPress que realmente exijam esse conector, como edição de conteúdo no painel, e agrupar operações relacionadas.

## Registro de execução

| Data | Alteração | Evidência | Estado |
|---|---|---|---|
| 2026-12-02 | Auditoria inicial do storefront e criação deste plano | Código de `main`, configuração do projeto Vercel e histórico de deploy | Concluído |
| 2026-12-02 | Home passa a renderizar todos os produtos filtrados, sem botão "Ver mais" | Código atualizado; build Next.js passou no preview; falta inspeção visual autenticada | Em execução |
| 2026-12-02 | Cards passam a exibir três CTAs e links de âncora para tamanhos/compra; variação exige seleção explícita | Código atualizado; build Next.js passou no preview; mensagem de seleção de tamanho refinada para não parecer indisponibilidade | Em execução |
| 2026-12-02 | Remoção da exclusão fixa do produto ID 2474 | Store API confirmou Camiseta Max Verstappen em estoque e comprável; removida exclusão fixa para cumprir requisito de catálogo completo | Em execução |
| 2026-12-02 | Investigação da navegação dos cards | 8 rotas atuais da home responderam HTTP 200; removida semântica concorrente `role=button` do Link da imagem e adicionado bloqueio de navegação acidental após arrastar; build Next.js do commit `3e28695` passou. Clique real em navegador ainda pendente por proteção SSO | Em execução |
| 2026-12-02 | Verificação do domínio público e dependências do backend | `unrush.com.br` continua no Hostinger/WordPress; o Next.js usa o domínio raiz como base da Store API e como destino do carrinho/checkout. Corte de DNS bloqueado até separar o backend em subdomínio e validar sessão/pagamento | Bloqueado |

## Regra de comunicação

Ao final de cada lote, informar:
- o que foi alterado;
- quais arquivos foram afetados;
- commit/PR/preview;
- quais testes passaram;
- o que permanece pendente ou bloqueado.

Não anunciar publicação em produção antes de validação e aceite.
