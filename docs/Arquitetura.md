# Arquitetura — CírculoApp

## Visão geral

Monorepo com uma aplicação web (Next.js, App Router) e, a partir das Fases
2/4/5, um app nativo (React Native + Expo) em `mobile/`, ambos consumindo a
mesma API web hospedada na Hostinger. Sem Docker. Sem ORM.

## Decisões (ADR)

### ADR-001 — Stack web: Next.js + Tailwind CSS + shadcn/ui

Mesmo padrão já usado e validado em produção no projeto "Meu Amigo José" (mesmo
usuário, mesma conta Hostinger). Reduz risco de infraestrutura desconhecida:
reaproveita o padrão de `server.js` + `next build --webpack` + deploy via app
Node.js (Phusion Passenger) já comprovado.

### ADR-002 — Monorepo com `mobile/` para o app nativo

O app nativo (React Native + Expo) vive na mesma raiz de repositório, em
`mobile/`, consumindo a mesma API do Next.js (`app/api/` quando existir). Um
repositório só simplifica a governança documental (um `CLAUDE.md`, um
`docs/Progresso.md`) e a rastreabilidade de regras de negócio compartilhadas
entre as duas superfícies. Scaffold criado vazio na Fase 1; funcionalidade real
a partir das Fases 2 (auth mobile) e 4/5 (vínculos, mapa, localização em
segundo plano).

### ADR-003 — Deploy: Hostinger, app Node.js (Phusion Passenger), sem Docker

Hostinger (shared/Business via hPanel) não oferece runtime Docker para este
tipo de plano. O padrão do recurso "app Node.js" exige um `server.js` na raiz
como entrypoint e usa Phusion Passenger para gerenciar o processo. Build usa
`next build --webpack` (saída `output: "standalone"`), pelo mesmo motivo
documentado em "Meu Amigo José": evitar incompatibilidades do Turbopack em
produção nesse ambiente.

### ADR-004 — App nativo com captura de localização em segundo plano real

Decisão tomada explicitamente pelo usuário (2026-12-25), mesmo com os riscos
documentados: captura de localização com app fechado/tela bloqueada não é
confiável em PWA/navegador, especialmente no iOS. Solução: React Native +
Expo (com EAS Build, para não depender de macOS local) + biblioteca nativa de
background geolocation. Isso implica:

- Necessidade de conta Apple Developer Program (~US$99/ano) e Google Play
  Developer (~US$25 único) — fora do orçamento de hospedagem Hostinger.
- Revisão de loja mais rigorosa (declaração de uso de localização em segundo
  plano, justificativa de propósito).
- Necessidade de pelo menos um dispositivo físico iOS e um Android para
  validar o comportamento (emulador/simulador não reproduz background
  location de forma confiável).
- UX obrigatória: toggle de pausa que interrompe a coleta em segundo plano de
  verdade (RN-MAPA-001), e comunicação clara ao titular sobre o consumo de
  bateria — não pode virar "rastreamento oculto" (seção 8 do prompt mestre).

**Correção de escopo (2026-12-26, decisão do usuário para a Fase 6)**:
submissão às lojas (TestFlight/Play Store) fica **fora de escopo por
enquanto** — a validação com usuários reais acontece primeiro via
distribuição manual de APK Android pelo WhatsApp (ver
`releases/android/README.md`), sem conta Google Play Developer nem revisão
de loja nenhuma. iOS segue sem solução equivalente: a Apple não tem um
caminho de instalação fora de App Store/TestFlight, e mesmo TestFlight
exige a conta Apple Developer Program paga — por isso, iOS fica
explicitamente fora de escopo desta etapa, não só a submissão pública.

### ADR-005 — Banco de dados: MySQL sem ORM (a partir da Fase 2)

Mesmo padrão de "Meu Amigo José": MySQL hospedado na Hostinger, acesso via
`mysql2/promise`, SQL parametrizado direto, sem ORM. Detalhar schema completo
em migração versionada quando a Fase 2 começar.

### ADR-006 — Autenticação: NextAuth.js + Argon2id (a partir da Fase 2)

NextAuth.js para o fluxo Google OAuth do PBI02; Argon2id via `hash-wasm` caso
seja necessário algum fallback de credencial local (a confirmar na Fase 2 —
o prompt mestre não exige senha própria, só Google + biometria/passkey).

### ADR-007 — Sessão JWT com identidade mínima; permissões sempre do banco

NextAuth com estratégia `jwt` (sem tabela de sessão própria): o token carrega
só `contaId`, `googleSub` e `papel`. As três permissões individuais (perfil,
vínculos, mapa) nunca entram no token — são lidas de `permissoes` no banco a
cada requisição protegida (Server Action ou rota). Motivo: RN-PERM-003 exige
que revogar uma permissão interrompa o acesso imediatamente; um JWT assinado
não pode ser invalidado antes de expirar, então ele só pode carregar o que é
seguro ficar "desatualizado" por alguns minutos (identidade/papel), nunca o
que precisa reagir na hora (permissões finas).

### ADR-008 — Admin inicial: script manual, nunca automático

Nenhum caminho do fluxo de login promove uma conta a `admin` sozinho — isso
violaria a regra explícita do prompt mestre ("nunca promover automaticamente
o primeiro visitante"). Em vez disso, `scripts/provisionar-admin.mjs` é
rodado manualmente por quem tem acesso direto à infraestrutura (local,
apontando para o banco de produção via variável de ambiente), e só promove
uma conta que já existe. Todo uso do script grava uma linha em `auditoria`.

### ADR-009 — `next` fixado em versão recente com patch de segurança; build sempre via `--webpack`

Após a Fase 2 revelar (via `npm audit`) dezenas de advisories acumulados em
`next@15.1.6` (vários críticos, incluindo RCE não autenticado), `next` passa
a ser atualizado para `16.5.3` (igual ao "Meu Amigo José") e deve ser mantido
em versão patched — `npm audit` entra na checklist padrão do Security
Specialist a partir de agora. Build de produção usa `next build --webpack`
(nunca o Turbopack default do Next 16). Next 16 também renomeou a convenção
`middleware.ts` para `proxy.ts` — já adotado aqui.

**Correção (2026-12-26)**: a frase original desta ADR ("sem `--webpack`,
`@apply` falha silenciosamente") estava **incompleta** — `--webpack` nunca
corrigiu o processamento de `@apply`/`@tailwind`, só mudou o sintoma de
"warning visível" (Turbopack) para "falha totalmente silenciosa, CSS
inválido publicado sem erro nenhum" (webpack sem `postcss.config.mjs`). A
causa raiz real, só encontrada quando o usuário reportou produção sem
nenhum estilo, era a ausência de `postcss.config.mjs` (o webpack do Next.js
só carrega `@tailwindcss/postcss` se esse arquivo existir — confirmado lendo
`node_modules/next/dist/build/webpack/config/blocks/css/plugins.js`) somada
à falta de um bloco `@theme` mapeando os tokens de cor do shadcn/ui
(`--background`, `--border` etc.) para o Tailwind v4. Ambos corrigidos:
`postcss.config.mjs` criado; `app/globals.css` ganhou `@theme inline` com os
tokens de cor/raio usados pelos componentes. Detalhes completos em
`docs/Memoria.md`.

### ADR-010 — Sem ambiente de teste/homologação; `git push` para `main` É o deploy real

Confirmado pelo usuário em 2026-12-26 (mesmo padrão já usado em "Meu Amigo
José"): não haverá ambiente de staging/homologação separado — só o ambiente
real (produção), em `metric-deeppink-squid-10.hostingersite.com` (domínio
temporário). A Hostinger tem integração Git configurada: todo `push` para
`main` dispara automaticamente `npm install` + `npm run build` + deploy
(confirmado por log de build real). A partir de agora, commit/push para o
GitHub **é** publicar em produção — não são mais dois gates distintos (ver
`CLAUDE.md`, seção "Publicação").

**Implicação de risco**: sem staging, não há rede de segurança entre um bug
e o site quebrado para o usuário final. Mitigação: verificação local mais
rigorosa antes de cada push (lint/typecheck/test/build rodados diretamente,
mais inspeção do resultado renderizado quando a mudança afeta UI/CSS/fluxo
de autenticação — não só os comandos passando, ver o incidente de Tailwind
em `docs/Memoria.md`). Desenvolvimento local continua possível (`npm run
dev`), mas sem banco MySQL real acessível (host `127.0.0.1` da Hostinger é
loopback-only) — testes locais que dependem do banco continuam mockando
`lib/db.ts`.

### ADR-011 — Fase 3: login exigido antes de conteúdo; admin com bypass só na própria conta

Decisão do usuário (2026-12-26): a partir da Fase 3, Mapa/Pessoas/Perfil/
Configurações nunca mostram conteúdo (nem shell demonstrativo) para visitante
sem sessão — mostram um prompt de login (`components/RequerLogin.tsx`,
RN-AUTH-008), revogando RN-PERM-004. Além disso, o papel Administrador tem as
três permissões individuais liberadas automaticamente **para a própria
conta** (RN-PERM-006), sem depender de outro admin — decisão tomada via
`AskUserQuestion` para evitar a interpretação mais ampla ("admin vê dados de
qualquer conta"), explicitamente descartada: RN-VINCULO-001/002 e
RN-PRIV-002 permanecem intactas. Implementado em `lib/auth/permissoes.ts`
(`verificarPermissao` recebe `papel` opcional; retorna `true` sem consulta ao
banco quando `papel === "admin"`).

A tela inicial (`app/page.tsx`, T-01) foi redesenhada nesta fase para um
layout de login em duas colunas (painel de marca + cartão de autenticação),
a pedido do usuário, usando exclusivamente os tokens de cor já definidos em
`app/globals.css` (`accent`, `background`, `foreground`, `muted`, `border`,
`destructive`) — nenhuma cor nova foi introduzida. O cabeçalho (`Header`)
passou a se ocultar nessa rota (`usePathname() === "/"`), já que a tela de
login tem navegação própria.

### ADR-012 — App-shell pós-login: menu lateral fixo + header de identidade

Decisão do usuário (2026-12-26): a partir desta mudança, a navegação entre
funcionalidades (Visão Geral, Mapa, Pessoas, Perfil, Configurações) deixa de
ser uma lista de links horizontais no `Header` e passa a ser um menu lateral
fixo (`components/Sidebar.tsx`), com o `Header` reduzido a uma barra de
identidade (avatar, nome, email, papel) + logout + logo. `app/layout.tsx`
decide em um único ponto se o "shell" (Header+Sidebar) aparece: só quando
`auth()` retorna sessão — sem sessão, `children` é renderizado puro (tela de
login em `/`, ou os prompts `RequerLogin` nas demais rotas, sem nenhum chrome
em volta). Isso substitui o mecanismo anterior de ADR-011 (`Header` se ocultar
via `pathname === "/"`), que era frágil por depender de uma rota hardcoded —
o novo critério é sempre "há sessão?", não "qual é a URL?".

Consequência técnica: como `Header` é Client Component (precisa de estado
local para o menu mobile) e passou a oferecer logout, o botão "Sair" não pode
usar a closure inline `"use server"` do padrão anterior — foi extraída para
`lib/actions/auth.ts` (`sairAction`), importada e usada como `action` de um
`<form>` normal. `Sidebar` é posicionado com `fixed` (não como irmão flex no
layout), o que permite que ele seja renderizado dentro da árvore de `Header`
sem afetar seu posicionamento visual; o conteúdo principal reserva espaço à
esquerda só em telas `md:` e maiores (`md:pl-60`), com um menu mobile em
overlay controlado pelo próprio `Header`.

Consequência de regra de negócio: RN-PERM-007 (permissões do admin
persistidas como habilitadas, não só bypass em runtime) foi adicionada junto,
para que o dashboard "Visão Geral" (T-06) e o painel de Configurações (T-05)
mostrem um estado honesto — sem essa persistência, a Visão Geral listaria as
permissões do próprio admin como "aguardando liberação" mesmo ele tendo
acesso de fato, o que seria uma informação simulada/incorreta na tela.

### ADR-013 — Fase 4: tabela `convites` única (tipo `convite`/`solicitacao_reciproca`) + anti-enumeração estendida ao bloqueio

Decisão de modelagem (2026-12-26), a partir do fluxo detalhado que o usuário
descreveu via `AskUserQuestion`: uma única tabela `convites` serve tanto o
convite manual por email quanto a "solicitação recíproca" automática gerada
ao aceitar um convite (RN-VINCULO-005), diferenciados por uma coluna `tipo`.
Motivo: as duas situações compartilham exatamente a mesma semântica de
idempotência — "solicitar novamente" é sempre um `UPDATE` para `status =
'pendente'` sobre a mesma chave única `(solicitante_conta_id,
destinatario_email)`, nunca uma linha nova — então separar em duas tabelas
duplicaria essa lógica sem ganho.

Consequência de segurança: a garantia de anti-enumeração já exigida pela
RN-VINCULO-004 ("não revelar se um email já tem conta") foi estendida, por
decisão própria durante a implementação, ao estado de bloqueio — quando
existe um `bloqueio` entre duas contas, `enviarConvite`/`solicitarNovamente`/
`responderConvite` devolvem a mesma resposta de sucesso aparente que
devolveriam em qualquer outro caso, sem persistir nenhuma mutação, para que
nenhuma das duas pontas consiga inferir que foi bloqueada a partir do
comportamento observável do sistema.

Três tabelas novas (`db/migrations/003-vinculos.sql`): `convites`, `vinculos`
(direcional: `sharer_conta_id` compartilha, `observer_conta_id` vê;
`ativo=false` preserva histórico ao revogar em vez de apagar a linha) e
`bloqueios`. Todas usam `CHECK` no MySQL (8.0.16+) para impedir linhas
auto-referenciadas (`sharer <> observer` etc.) também no nível do banco, além
da validação na aplicação.

Escopo explicitamente fora desta entrega (decisões transparentes, não
pedidas e reversíveis com baixo custo se o usuário discordar): apelido/avatar
por vínculo (RN-VINCULO-003) e expiração de convite. "Desbloquear" foi
incluído por simetria/segurança, também sem pedido explícito — ver
RN-VINCULO-006.

**Correção pós-revisão (2026-12-26)**: o Security Specialist encontrou que
`enviarConvite` quebrava parcialmente a anti-enumeração — quando o email já
correspondia a uma conta com vínculo ativo na direção observada, a função
devolvia uma mensagem diferente ("Vocês já têm esse vínculo.") e executava
menos consultas do que o ramo "email sem conta". Corrigido unificando a
mensagem de sucesso e sempre executando a mesma sequência de consultas
(usando uma conta-sentinela `0`, que nunca corresponde a um ID real, quando
o email não tem conta) — ver RN-VINCULO-004 atualizada.

### ADR-014 — Server Actions chamadas de `<form action>` precisam de `revalidatePath` explícito

Depois do primeiro teste real de ponta a ponta da Fase 4 (duas contas Google
reais, uma aceitando o convite da outra), o usuário reportou que clicar em
Aceitar/Recusar/Bloquear/Desbloquear parecia "sem efeito" — mas, ao atualizar
a página manualmente, a ação tinha sido aplicada com sucesso. Ou seja: a
mutação no banco sempre funcionou; só a tela não refletia o resultado sem um
reload manual.

Causa: nenhuma das Server Actions de `lib/actions/vinculos.ts` (nem
`atualizarPermissao` em `lib/actions/permissoes.ts`) chamava
`revalidatePath()`. Um `<form action={servidor}>` não invalida
automaticamente, por si só, o Router Cache do cliente para a rota atual —
mesmo em rotas `force-dynamic`, que garantem dado fresco no SERVIDOR a cada
requisição, mas não instruem o CLIENTE a descartar a versão que já tinha em
memória depois de uma submissão de formulário.

Correção: toda Server Action de `lib/actions/vinculos.ts` que muda estado
passa a chamar `revalidatePath("/pessoas", "layout")` ao final (o tipo
`"layout"` invalida também o layout raiz compartilhado por todas as rotas,
atualizando o badge de convites pendentes no `Sidebar`/`Header` no mesmo
round-trip); `atualizarPermissao` passa a chamar
`revalidatePath("/configuracoes", "layout")`. Nenhuma mudança de
comportamento de negócio — só a tela agora reflete o que o banco já fazia
desde a primeira versão.

### ADR-015 — Menu lateral oculta funcionalidades sem permissão (RN-PERM-009)

Pedido explícito do usuário: "se a pessoa não tem acesso a uma
funcionalidade, nem é preciso exibir no menu para ela". `app/layout.tsx`
passou a buscar `listarPermissoes(contaId)` (já existente, usada antes só na
Visão Geral) e repassar um mapa `{ perfil, vinculos, mapa }` através de
`Header` até `Sidebar`, que filtra os itens de navegação contra esse mapa
(e contra `isAdmin` para "Configurações"). "Visão Geral" nunca é filtrada —
não é uma das três permissões individuais. Isso é puramente de navegação:
acessar a URL diretamente continua mostrando o aviso de "aguardando
liberação" (RN-PERM-005) — a checagem de autorização no servidor
(RN-PERM-002) não muda.

### ADR-016 — Fase 5: Leaflet + OpenStreetMap; atualização por polling, não WebSocket/SSE

Decisões confirmadas com o usuário via `AskUserQuestion` antes de implementar
(a ADR-012 já registrava "provedor de mapa a definir" — resolvida aqui):

- **Provedor de mapa: Leaflet + OpenStreetMap** (`leaflet` + `react-leaflet`),
  em vez de Google Maps ou Mapbox — gratuito, sem chave de API, sem custo por
  carregamento, mesmo espírito de redução de custo/risco já seguido no
  projeto (ADR-001/003). Next.js App Router exige carregar o mapa só no
  cliente: `components/mapa/MapaVinculos.tsx` (o mapa de verdade) só é
  importado via `next/dynamic(..., { ssr: false })`, a partir de um wrapper
  Client Component (`MapaVinculosClient.tsx`) — `ssr: false` não é permitido
  diretamente num Server Component (`app/mapa/page.tsx`), só a partir de um
  Client Component. Sem esse cuidado, o build quebra com `window is not
  defined` (Leaflet acessa `window`/`document` na importação do módulo).
- **Atualização "em tempo real" via polling periódico no cliente** (a cada
  20s), não WebSocket/SSE — a Hostinger roda o app via Phusion Passenger
  (shared hosting, sem processo dedicado para conexão persistente), e
  nenhuma outra parte do projeto usa WebSocket/SSE; polling é consistente
  com o padrão já usado (badge de convites, Visão Geral) e não introduz
  infraestrutura nova.
- **Escopo desta entrega: só web.** App nativo (`mobile/`) continua scaffold
  vazio — background location real depende de contas Apple/Google Developer
  ainda não compradas (ADR-004). A captura no navegador usa
  `navigator.geolocation.watchPosition` só enquanto a aba `/mapa` estiver
  aberta, sem prometer rastreamento em segundo plano (RN-PRIV-001).
- **Pausar/desativar o compartilhamento apaga a posição salva** no banco
  (`DELETE`, não um `ativo = false`) — decisão confirmada com o usuário,
  registrada como RN-MAPA-004 em `docs/RegrasNegocio.md`.

**Autorização por objeto**: `listarLocalizacoesVisiveis()` nunca faz uma
consulta geral de posições — sempre `JOIN vinculos ... WHERE
observer_conta_id = ? AND ativo = true`, reaproveitando a mesma tabela e
relação `vinculos` da Fase 4 (RN-VINCULO-001/002). Revogar um vínculo
(`revogarVinculo`, já existente) já basta para que aquele observer pare de
ver a posição, sem precisar de nenhuma lógica adicional em `localizacoes`.

Nova tabela `localizacoes` (`db/migrations/004-localizacao.sql`): uma linha
por conta *atualmente* compartilhando (chave primária `conta_id`, não um
`id` próprio) — ausência de linha já expressa "não está compartilhando",
sem precisar de uma coluna booleana separada.

### ADR-017 — Cliente Android Expo e API móvel autenticada (2026-12-28)

- O app Android vive em `mobile/` (Expo Router, SDK 52) e consome rotas
  `/api/mobile/*`; a web continua no Next.js e ambos reaproveitam regras e
  persistência existentes.
- Login usa Google ID token validado no backend. O backend emite JWT HS256 de
  30 dias com `AUTH_SECRET`; o cliente mantém o token em SecureStore.
- Serviço de localização em segundo plano usa Expo Location/Task Manager e
  notificação persistente Android. O mapa mantém OpenStreetMap/Leaflet dentro
  do WebView e usa polling. Fila offline continua fora do escopo.
- Build de validação usa EAS preview APK e plano individual gratuito. EAS
  account/project e OAuth Android com SHA-1 de assinatura ainda são requisitos
  para produzir o artefato instalável; não há segredo embutido no app.

## Camadas

- **Apresentação**: `app/` (Next.js App Router), componentes em `components/`.
- **Regras de negócio**: `lib/` (Server Actions e validações) — a partir da
  Fase 2: `lib/auth/` (idempotência de conta, checagem de permissão),
  `lib/actions/permissoes.ts`; a partir da Fase 4: `lib/actions/vinculos.ts`
  (convites, vínculos direcionais, bloqueio).
- **Persistência**: MySQL via `mysql2/promise`, pool em `lib/db.ts` — a partir
  da Fase 2.
- **Integrações externas**: Google OAuth (Fase 2), biometria/WebAuthn (Fase 2/6),
  Leaflet + OpenStreetMap (Fase 5, ADR-016).

## Histórico

- 2026-12-25 — Criação do documento na Fase 1, com ADR-001 a ADR-006.
- 2026-12-25 — Fase 2: ADR-007 (sessão JWT + permissões sempre do banco) e
  ADR-008 (admin inicial via script manual, nunca automático).
- 2026-12-25 — Fase 2 (correção pós-revisão): ADR-009 (`next` atualizado para
  16.5.3 por segurança, build sempre `--webpack`, `proxy.ts`).
- 2026-12-26 — ADR-009 corrigida: causa raiz real do CSS não compilado era
  `postcss.config.mjs` ausente + tokens de cor sem `@theme`, não o Turbopack.
- 2026-12-26 — ADR-010: sem ambiente de teste, `git push` para `main` é o
  deploy real na Hostinger (integração Git automática).
- 2026-12-26 — Fase 3: ADR-011 (login exigido antes de conteúdo via
  `RequerLogin`; admin com bypass de permissão só na própria conta; tela
  inicial redesenhada em duas colunas com os tokens de cor já existentes).
- 2026-12-26 — ADR-012: navegação pós-login migrada para menu lateral fixo +
  header de identidade; `app/layout.tsx` decide o shell por sessão, não por
  rota; logout extraído para Server Action própria (`lib/actions/auth.ts`).
- 2026-12-26 — ADR-013: Fase 4 (Vínculos) — tabela `convites` única para
  convite manual e solicitação recíproca automática; anti-enumeração
  estendida ao bloqueio; três tabelas novas em
  `db/migrations/003-vinculos.sql`.
- 2026-12-26 — ADR-014/015, pós-teste real de ponta a ponta: `revalidatePath`
  adicionado às Server Actions de vínculos/permissões (botões pareciam "sem
  efeito" sem reload manual); menu lateral passa a ocultar funcionalidades
  sem permissão (RN-PERM-009); `listarContasPendentes` renomeada/corrigida
  para `listarTodasContas` (RN-PERM-008 — uma conta já aprovada não podia
  sumir da tela de Configurações); login Google ganhou seletor de contas;
  logout passa a sempre voltar para a tela principal.
- 2026-12-26 — ADR-016: Fase 5 (Mapa) — Leaflet + OpenStreetMap (sem custo,
  sem chave de API), atualização por polling periódico no cliente (sem
  WebSocket/SSE), escopo só web nesta entrega, pausar apaga a posição salva
  (RN-MAPA-004). Nova tabela `localizacoes`
  (`db/migrations/004-localizacao.sql`). Autorização por objeto via vínculo
  ativo (RN-MAPA-005), reaproveitando `vinculos` da Fase 4.
- 2026-12-26 — ADR-004 corrigida: Fase 6 restrita a Android nesta etapa,
  distribuição manual de APK pelo WhatsApp (`releases/android/`), sem
  submissão a nenhuma loja por enquanto; iOS fica fora de escopo (exige
  conta Apple Developer Program mesmo só para TestFlight).
