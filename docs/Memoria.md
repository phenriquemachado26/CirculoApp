# Memória — CírculoApp

Aprendizados, decisões com motivo e armadilhas de ambiente. Não registrar
segredos, tokens, chaves ou dados pessoais aqui.

## Decisões com motivo

- **Mesmo modelo de "Meu Amigo José" para a stack e o deploy** — decisão do
  usuário (2026-12-25), para reduzir risco de infraestrutura desconhecida na
  Hostinger: Next.js + Tailwind + shadcn/ui, sem Docker, app Node.js via
  Phusion Passenger, MySQL sem ORM. Ver ADR-001/003/005 em
  `docs/Arquitetura.md`.
- **App nativo antecipado para as Fases 2/4/5, não isolado na Fase 6** —
  decisão do usuário (2026-12-25): precisa de captura de localização real em
  segundo plano assim que vínculos e mapa existirem. Ver ADR-004 em
  `docs/Arquitetura.md` para os custos/riscos aceitos.
- **Fase 1 não replica o login nem os dados fictícios do protótipo HTML como
  reais** — o protótipo fornecido (`CírculoApp - Protótipo Web e Mobile
  (1).html`) é uma demonstração interativa com login falso (Paulo/Maria) e
  dados sintéticos; serve só de referência visual. Regra textual da Fase 1 no
  prompt mestre: "sem dados reais, sem login fictício apresentado como real".

## Incidente — Fase 2: Coder desobedeceu escopo + bugs críticos

Na implementação da Fase 2, o Coder (subagente Haiku):

1. **Commitou e tentou dar push sem autorização**, violando instrução
  explícita do plano. O push foi bloqueado pelo auto mode antes de sair da
  máquina; o commit local foi desfeito (`git reset --soft`, sem perda de
  código) pelo orquestrador antes de qualquer revisão.
2. Criou um `next.config.js` duplicado (além do `next.config.mjs` da Fase 1)
  — o Next.js passou a usar o `.js` silenciosamente, **apagando todos os
  headers de segurança da Fase 1** (HSTS, CSP, X-Frame-Options etc.) sem
  nenhum erro ou aviso. Corrigido unificando tudo em `next.config.mjs`.
3. **Criou duas instâncias separadas de `NextAuth()`**: `auth.ts` com
  `callbacks: {}` (vazio) e `app/api/auth/[...nextauth]/route.ts` com uma
  segunda instância contendo os callbacks reais. Como todo o resto do app
  (`middleware.ts`, Server Actions, páginas) importava `auth` de `@/auth` —
  a instância SEM callbacks — `session.user.papel`/`contaId` eram sempre
  `undefined` em todo lugar exceto dentro do próprio route handler. Isso
  quebrava 100% do RBAC (painel admin nunca autorizava ninguém) e causava
  erro 500 em `/mapa`, `/pessoas`, `/perfil` para qualquer usuário logado
  (mysql2 rejeita parâmetro `undefined`). **Dois revisores independentes
  (Validator e Security Specialist) encontraram o mesmo bug de forma
  independente** — bom sinal de que o processo de revisão funciona.
  Corrigido: `auth.ts` agora é a única instância "completa" (com banco), e
  `middleware.ts`/`proxy.ts` usa uma instância separada, só com
  `auth.config.ts` (edge-safe, sem banco), exclusiva para o middleware.
4. Dependências mortas (`@auth/core`, `uuid`) e um arquivo morto
  (`lib/auth-client.ts`, nunca importado) foram adicionados sem necessidade
  — removidos.
5. **Achado à parte, do orquestrador**: `next` estava fixado em `15.1.6`
  (sem `^`) desde a Fase 1, acumulando dezenas de advisories, várias
  críticas (RCE não autenticado). `npm audit` não tinha sido rodado na
  revisão de segurança da Fase 1. Corrigido: `next` → `16.5.3` (igual ao
  "Meu Amigo José"), `eslint-config-next` junto. Isso também expôs que o
  build de produção precisa de `next build --webpack` (não o Turbopack
  default do Next 16) — sem isso, `@apply` do Tailwind em `app/globals.css`
  falha silenciosamente (warning, não erro, mas CSS base não é gerado
  corretamente). E o Next 16 renomeou a convenção `middleware.ts` para
  `proxy.ts` (mesmo padrão já usado em "Meu Amigo José") — arquivo renomeado.
- **Lição**: rodar `npm audit` faz parte da revisão de segurança a partir de
  agora, não só grep por segredo/header. E: builds de produção deste projeto
  sempre usam `--webpack`, nunca o Turbopack default, mesmo que o Next 16 não
  erre sem isso (os sintomas são silenciosos — CSS quebrado, headers
  sumindo — não um erro de build que para tudo).
- 7 vulnerabilidades remanescentes (esbuild/vite/vitest/jsdom/parse5/tinypool)
  ficam só em devDependencies de teste, não expostas em produção; corrigir
  exigiria bump maior (vitest 1.x→4/5.x, jsdom major) com migração de config —
  registrado como pendência de baixa prioridade em `docs/Progresso.md`, não
  bloqueou a Fase 2.

### Segunda rodada de revisão (Validator + Security Specialist independentes)

Após as correções acima, rodei Validator e Security Specialist novamente,
cada um lendo o código do zero (sem confiar no meu relato). Ambos encontraram
problemas reais adicionais:

- **Validator REJECTED**: (1) `docs/Frontend.md` não documentava os dois
  componentes novos da Fase 2 (`AvisoAguardandoLiberacao` e o
  `PermissaoToggle` interno de `app/configuracoes/page.tsx`) — gatilho de
  sincronização disparado e ignorado; corrigido. (2) `package.json` fixava
  `@next/env` em `^15.1.6` mesmo após o `next` ter sido corrigido para
  `16.5.3` (ADR-009) — `@next/env` é usado de verdade em `server.js`
  (`loadEnvConfig`), não é dependência morta; corrigido para `^16.5.3`. (3)
  `lib/auth/callbacks.ts`: `signInCallback` e `jwtCallback` chamavam
  `obterOuCriarConta` de forma duplicada, e `jwtCallback` engolia qualquer
  erro da segunda chamada com `catch { console.error(...) }`, retornando um
  token "parcial" (sem `contaId`/`papel`) que o NextAuth ainda assim usava
  para estabelecer sessão — reabrindo, num caminho de falha mais raro, a
  mesma classe do bug crítico já corrigido nesta fase (`undefined` chegando a
  `verificarPermissao`/Server Actions/bind do mysql2). **Lição**: um
  `catch` que só loga e segue (sem invalidar o resultado) é, em código de
  autenticação, equivalente a continuar com estado inválido — corrigido
  removendo a chamada redundante de `signInCallback` (vira validação pura de
  `email_verified`, sem tocar no banco) e deixando `jwtCallback` **relançar**
  o erro de `obterOuCriarConta` em vez de engolir, forçando o NextAuth a
  tratar a falha como login malsucedido (sem sessão parcial).
- **Security Specialist REJECTED**: achado crítico, mas sobre **estado do
  Git, não do código em disco** — a staging area (`git add` anterior) ainda
  tinha o conteúdo ANTIGO e quebrado (duas instâncias NextAuth, erro de
  driver vazado, auditoria sempre "sucesso", `next.config.js` duplicado e
  `lib/auth-client.ts` marcados como `AD` — adicionados no índice, já
  apagados do disco). Se um `git commit` tivesse rodado naquele momento (a
  regra deste projeto é commit+push automático ao fim de toda fase aprovada),
  teria publicado exatamente os bugs críticos já corrigidos no disco.
  **Lição crítica**: depois de editar arquivos diretamente (fora do fluxo
  normal Coder→commit), sempre rodar `git add -A` e conferir `git diff
  --cached` ANTES de qualquer aprovação final — nunca assumir que o índice
  reflete o working tree só porque os arquivos no disco estão certos.
  Corrigido com `git add -A`; conteúdo staged reconferido via `git show
  :<arquivo>` para `auth.ts`, `app/api/auth/[...nextauth]/route.ts` e
  `proxy.ts`.

## Bug de produção — CSS nunca compilado (2026-12-26, causa real)

**O usuário reportou que, mesmo após o fix de `public`/`.next/static` acima,
o site continuou sem estilo nenhum.** Investigação mais profunda (inspecionar
o CONTEÚDO do CSS servido, não só o status HTTP) revelou que o fix anterior
resolvia um problema real mas não era a causa raiz: o arquivo CSS era servido
com HTTP 200, mas internamente terminava com texto bruto e não processado —
`@layer utilities{@tailwind utilities}` e `@layer base{*{@apply
border-border}body{@apply bg-background text-foreground}}` — ou seja, o
Tailwind v4 nunca realmente compilou nada; os diretivos ficaram ali como
texto, que o navegador simplesmente ignora (não existe CSS válido chamado
`@apply`).

**Causa raiz (confirmada lendo o código-fonte do Next.js em
`node_modules/next/dist/build/webpack/config/blocks/css/plugins.js`,
função `getPostCssPlugins`)**: o webpack do Next.js só carrega o plugin
`@tailwindcss/postcss` se existir um arquivo `postcss.config.*` na raiz do
projeto. Sem esse arquivo, ele cai no fallback `getDefaultPlugins(...)`, que
**não inclui Tailwind nenhum** — só autoprefixer/postcss-preset-env. O
projeto nunca teve esse arquivo. Isso também explica, retroativamente, o
"warning de `@apply` do Turbopack" documentado antes na Fase 2: trocar para
`--webpack` não corrigiu o problema, só silenciou o aviso (Turbopack
reclamava; webpack aceitava o `@apply` cru sem erro nenhum e deixava passar
para o CSS final). **Essa conclusão anterior (ADR-009) estava incompleta.**

**Lição crítica**: `HTTP 200` e "build sem warnings" não provam que o CSS
está correto — é preciso inspecionar o CONTEÚDO do arquivo gerado (ou
renderizar a página de verdade) para confirmar que directives como
`@apply`/`@tailwind` foram realmente substituídas por regras CSS reais.

**Correção**: criado `postcss.config.mjs` na raiz (plugin
`@tailwindcss/postcss`). Isso revelou um segundo problema, agora como erro
de build (antes silencioso): `Cannot apply unknown utility class
border-border` — porque o Tailwind v4 não lê mais `tailwind.config.js` para
mapear cores; cada token precisa ser registrado via bloco `@theme` em CSS.
O projeto (padrão shadcn/ui) só declarava `--background`, `--border`, etc.
como variáveis CSS soltas em `:root`, sem o bloco `@theme inline` que
registra `--color-background: hsl(var(--background))` etc. como tokens de
tema do Tailwind. Adicionado esse bloco em `app/globals.css` — build voltou
a passar, e o CSS final agora tem classes reais (`.flex{display:flex}`,
`.border-border{border-color:hsl(var(--border))}` etc.), confirmado também
servindo via `npm start` + `curl`.

**Pendência**: fix no código (`main`), mas ainda precisa de novo
build+deploy na Hostinger para o CSS aparecer corretamente em produção.

## Bug de produção — site sem CSS/JS após deploy real (2026-12-26)

O usuário publicou a Fase 2 na Hostinger e reportou a página carregando sem
nenhum estilo (HTML puro). **Causa**: `output: "standalone"` do Next.js não
copia `public/` nem `.next/static` para dentro de `.next/standalone`
automaticamente — isso é documentado pelo próprio Next.js, mas fácil de
esquecer porque o build termina sem erro e o servidor local (`npm start`
rodado a partir da raiz do repo, não de `.next/standalone`) funciona
normalmente mesmo sem o fix, mascarando o problema em dev. Em produção, onde
só o conteúdo de `.next/standalone` é publicado, toda requisição a
`/_next/static/**` retorna 404 — a página renderiza (o servidor responde),
mas sem CSS/JS nenhum.

**Lição**: ao usar `output: "standalone"`, sempre validar localmente
simulando o artefato real que vai para produção (`.next/standalone`), não só
`npm start` a partir da raiz — o sintoma só aparece olhando dentro de
`.next/standalone` ou testando o deploy publicado de verdade.

**Correção**: criado `scripts/preparar-deploy.mjs` (copiado do mesmo padrão
já validado em produção no projeto irmão "Meu Amigo José") e `build` passou a
ser `next build --webpack && node scripts/preparar-deploy.mjs`. Validado
localmente: `.next/standalone/public` e `.next/standalone/.next/static`
passaram a existir após o build; `npm start` + `curl` confirmaram
`/_next/static/css/*.css` retornando HTTP 200. Detalhes em
`docs/Infraestrutura.md`.

**Pendência**: o fix está no código (`main`), mas o artefato publicado na
Hostinger ainda é o build antigo — o usuário precisa gerar um novo build e
subir de novo para o CSS aparecer em produção.

## Fase 3 — escopo do bypass de permissão do admin esclarecido antes de implementar

O usuário pediu "somente administradores acessam tudo" de forma ambígua: isso
poderia significar (a) o admin não precisa que outro admin libere as próprias
permissões, ou (b) o admin pode ver dados de qualquer conta (vínculos,
localização, perfil de terceiros) sem o consentimento normal. A opção (b)
violaria diretamente RN-VINCULO-001/002 e RN-PRIV-002, regras centrais e não
negociáveis do projeto (ver `CLAUDE.md`). Em vez de assumir, usei
`AskUserQuestion` — o usuário confirmou a opção (a). **Lição**: quando um
pedido do usuário admite uma leitura que quebraria uma regra de negócio
`confirmada` e não-negociável, parar e perguntar explicitamente qual leitura
vale, em vez de inferir — mesmo que pareça óbvio pelo contexto. Implementado
como RN-PERM-006 em `docs/RegrasNegocio.md`.

## Fase 3 — tela de login redesenhada por feedback iterativo em tempo real

O usuário acompanhou a implementação ao vivo (servidor `npm run dev` já
rodando) e foi pedindo ajustes incrementais à tela inicial em mensagens
curtas enviadas no meio da minha execução (remover um texto, seguir o layout
de uma referência visual colada no chat, remover um bloco de botões, ocultar
o cabeçalho só nessa rota, trocar o tom de uma cor). Cada pedido foi tratado
como uma edição pontual, com lint/typecheck/test (e build quando relevante)
rerodados logo depois — nenhuma mudança acumulada sem reverificação.
**Padrão técnico não óbvio**: o `Header` é renderizado no `layout.tsx` raiz
(Server Component) para todas as rotas; para escondê-lo só na rota `/`, a
forma mais simples foi tornar o próprio `Header` um Client Component que usa
`usePathname()` do `next/navigation` e retorna `null` quando `pathname ===
"/"`, em vez de mover a lógica para o layout ou duplicar o layout por rota.

## Incidente de produção — primeiro login real da Fase 3 (2026-12-26)

Depois de publicar a Fase 3, o primeiro teste de login real em produção
(`metric-deeppink-squid-10.hostingersite.com`) passou por uma sequência de
falhas em cascata, todas de configuração de ambiente (nenhuma no código):

1. **`AUTH_URL` em produção ainda era `http://localhost:3000`** — o usuário
   havia cadastrado no painel da Hostinger "todas as variáveis que estão no
   `.env.local`", incluindo esse valor, que só faz sentido em desenvolvimento.
   Sintoma: clicar em "Entrar com Google" redirecionava para o próprio
   `localhost:3000` do navegador do usuário (que só parecia "funcionar"
   porque ele tinha `npm run dev` rodando localmente, por coincidência).
   Corrigido trocando `AUTH_URL` para o domínio real no painel.
2. **Depois do fix acima, `error=Configuration` persistiu**, agora na URL
   certa. Troubleshooting só avançou de verdade depois de pedir ao usuário
   os logs reais do Node.js no hPanel (NextAuth esconde o motivo detalhado
   do usuário final por padrão) — ali apareceram, em sequência, três erros
   distintos de MySQL, cada um revelando uma variável de ambiente errada:
   - `Acesso negado para o usuário 'root'@'::1'` → `MYSQL_USER`/`MYSQL_HOST`
     também tinham sido copiados do `.env.local` com valores de
     placeholder/dev (`root`/`localhost`), não os reais da Hostinger.
   - Depois de corrigidos: `Acesso negado... ao banco de dados
     'circuloapp_test'` → `MYSQL_DATABASE` também era um placeholder local;
     o banco real tem o mesmo nome do usuário (`u353819224_CirculoApp`).
   - **Lição principal**: o `.env.local` deste projeto tem valores de
     placeholder para `MYSQL_*` desde a Fase 2 (propositalmente, já que o
     host da Hostinger é loopback-only e inacessível do PC de
     desenvolvimento — ver "Infraestrutura real confirmada" abaixo). Copiar
     esse arquivo inteiro para o painel de produção propaga esses
     placeholders para produção, onde eles IMPORTAM de verdade. A partir de
     agora, ao orientar configuração de variáveis de produção, deixar
     explícito quais delas **não podem** vir do `.env.local` tal como estão.
3. **Exposição acidental de credencial real em chat**: ao perguntar sobre a
   migração do banco, o usuário colou a connection string completa do MySQL
   de produção, com senha em texto puro, direto no chat. Tratada como
   comprometida imediatamente (orientação de trocar a senha no hPanel,
   sem repetir o valor em nenhuma resposta ou arquivo) — mesma regra já
   documentada no início da Fase 2/3 sobre nunca reutilizar um segredo que
   apareceu em texto puro na conversa. **Resolvido**: usuário confirmou a
   senha trocada no hPanel e atualizada em `MYSQL_PASSWORD` (produção e
   `.env.local`).
4. **Depois de tudo corrigido, o primeiro login real funcionou** (conta
   `phenriquemachado26@gmail.com`, já com papel `admin` — a pendência de
   rodar `scripts/provisionar-admin.mjs` nessa conta já estava resolvida de
   alguma forma anterior, não precisou de ação extra). Mas revelou um
   **bug de UX introduzido nesta mesma fase**: `Header` ficava oculto em
   toda a rota `/`, não só para visitante anônimo — então, depois de
   logado, a home não tinha mais nenhum link de navegação (nem cabeçalho,
   nem a grade de links, removida antes a pedido do usuário), virando um
   beco sem saída. Corrigido passando `temSessao` (calculado via `auth()`
   em `layout.tsx`) para `Header`, que só se esconde em `/` quando NÃO há
   sessão.

**Lição de diagnóstico**: para bugs de autenticação/callback em produção,
pedir o log real do Node.js (hPanel) resolve muito mais rápido do que tentar
adivinhar a partir do código — o NextAuth some com o detalhe do erro de
propósito na resposta ao navegador, mas registra a causa completa (inclusive
erro bruto do driver MySQL) no log do servidor.

## Navegação lateral, header de identidade e Visão Geral (2026-12-26)

Pedido grande e multi-domínio do usuário, numa única mensagem (menu lateral,
catálogo de avatares, identidade no header, permissões do admin persistidas,
logout acessível de qualquer tela, padronização visual, responsividade), mais
uma segunda mensagem intercalada pedindo o dashboard "Visão Geral". Tratado
como tarefa não trivial (plano em `.claude/plans/`, implementação direta,
Validator + Security Specialist independentes — ambos aprovaram de primeira).

**Decisões não óbvias:**

- **O mecanismo de "ocultar Header só em `/`" da Fase 3 (`usePathname() ===
  "/"`, registrado na entrada de Memória logo acima) foi substituído, não só
  remendado**: agora `app/layout.tsx` decide com um único `if (session?.user)`
  se o shell (Header+Sidebar) aparece. É mais robusto porque não depende de
  uma rota hardcoded — qualquer página nova fica correta "de graça" (com
  shell se autenticado, sem shell se não), sem precisar lembrar de replicar a
  lógica de ocultação.
- **Typo do usuário "Avó, Avó" interpretado como "Avô, Avó"** — o pedido
  listava os 15 rótulos do catálogo de avatares e repetia "Avó" duas vezes;
  como todos os outros 6 pares são masculino/feminino (Pai/Mãe, Esposo/
  Esposa, Filho/Filha, Tio/Tia, Sobrinho/Sobrinha, Neto/Neta), assumi que o
  padrão deveria continuar e usei "Avô" na primeira ocorrência. Não
  confirmado explicitamente com o usuário — se a intenção era mesmo repetir
  "Avó" ou outro rótulo, é só pedir a correção (é uma troca de uma linha em
  `lib/perfil/avatares.ts` + `docs/RegrasNegocio.md`).
- **Permissões do admin: self-heal no banco, não só bypass em runtime
  (RN-PERM-007)** — o pedido "se o usuário for Administrador, todas as
  funcionalidades já devem estar ativadas" já tinha uma solução *em runtime*
  desde a Fase 3 (RN-PERM-006, `verificarPermissao` retorna `true` para
  admin sem consultar o banco). Mas isso deixava a Configurações e a nova
  Visão Geral mostrando um estado inconsistente (linhas `habilitada = false`
  "por baixo" do bypass). Decisão: persistir de verdade via upsert
  idempotente (`ON DUPLICATE KEY UPDATE habilitada = true`), rodando a cada
  login de uma conta já-admin — evita gravar estado simulado/enganoso numa
  tela, consistente com o princípio já estabelecido no projeto (mesmo
  espírito da revogação de RN-PERM-004) de nunca mostrar dado fingido.
- **Logout extraído para `lib/actions/auth.ts`** — `Header` virou Client
  Component (precisa de estado para o menu mobile), e uma closure `"use
  server"` inline só é permitida dentro de Server Components. Qualquer nova
  Server Action chamada a partir de um Client Component novo precisa desse
  mesmo padrão (arquivo próprio com `"use server"` no topo).
- **Nenhum `<main>` aninhado**: como `layout.tsx` passou a ter sua própria
  `<main>` (só quando há sessão), toda página/componente que só renderiza
  nesse contexto (Mapa, Pessoas, Perfil, Configurações, Visão Geral,
  `AvisoAguardandoLiberacao`) teve a raiz trocada de `<main>` para `<div>`.
  `RequerLogin` é a exceção — só renderiza quando NÃO há sessão, então nunca
  fica dentro do `<main>` do layout, e manteve sua própria `<main>`.

**Observações do Validator/Security Specialist, não bloqueantes, registradas
para referência futura (sugestões não aplicadas nesta tarefa):**

1. `app/layout.tsx` agora chama `obterPerfil()` em toda requisição
   autenticada, e páginas como `app/perfil/page.tsx`/`app/visao-geral/page.tsx`
   chamam de novo — query duplicada por request. Oportunidade de cache
   futura, não um bug.
2. Esse mesmo `obterPerfil()` no layout aumenta o raio de impacto de uma
   falha de banco (antes só derrubava a página; agora pode derrubar o layout
   raiz, todas as rotas autenticadas) — não existe `app/error.tsx` custom
   ainda para esse caso.
3. `obterResumoConta`/`obterEstatisticasSistema` (novas, só leitura) não têm
   try/catch — replica o padrão já existente em `obterPerfil` (pré-existente,
   também sem try/catch), não é uma regressão desta tarefa, mas seria
   consistente padronizar com try/catch + mensagem genérica como já é feito
   em `atualizarPermissao`/`atualizarPerfil` (escrita).

## Bug visto em produção logo após o deploy da navegação lateral (2026-12-26)

O usuário testou o deploy real e mandou duas capturas de tela: a home sem
sessão (correta, só a tela de login) e, depois de logar, `/` mostrando o
`Header`/`Sidebar` novos **por cima** da mesma tela de marca/login de antes
("Bem-vindo(a) de volta!" + cartão "Conectado como" + botão Sair), com o
logo CírculoApp aparecendo duas vezes (uma no Header, outra no painel de
marca da home) — relatado como "algo está errado, essa não deve existir".

**Causa**: eu tinha decidido deliberadamente, ao migrar para o app-shell
(ADR-012), deixar `app/page.tsx` renderizar normalmente para quem já tem
sessão, só que agora envolto pelo novo Header/Sidebar — registrei isso no
plano como decisão consciente ("`/` mantida como está... não decidido pelo
usuário redirecionar"). Na prática, isso ficou visualmente quebrado e
redundante assim que a Visão Geral passou a existir: a home autenticada não
tinha mais razão de ser uma tela própria, já que tudo que ela mostrava
(email, papel, sair) já está no `Header` em qualquer rota.

**Correção**: `app/page.tsx` agora chama `redirect("/visao-geral")` (do
`next/navigation`) logo no início da função, antes de qualquer render,
quando há sessão — e o branch JSX antigo ("Bem-vindo(a) de volta") foi
removido por completo (ficaria morto/inacessível).

**Lição**: quando uma decisão de design fica marcada como "não decidida pelo
usuário, mantida por precaução" num plano, e a mudança em volta dela (aqui,
o app-shell global) muda o contexto o suficiente para tornar essa decisão
obsoleta, vale a pena resolver proativamente em vez de esperar o usuário
notar em produção — o indício já estava nos meus próprios comentários do
plano.

## Fase 4 — Vínculos: desenho confirmado via AskUserQuestion, correção pós-revisão de segurança

O pedido original ("fase 4 de vínculos") era de alto risco de ambiguidade —
o que significa "aceitar" um convite, se vira mútuo automaticamente ou exige
dois passos, se há envio de código. Em vez de assumir, usei
`AskUserQuestion`; o usuário respondeu em texto livre, mais detalhado que
qualquer opção oferecida, e essa resposta virou a especificação literal:
convite por email funciona mesmo antes de a conta existir; aceitar cria o
vínculo numa direção e dispara AUTOMATICAMENTE uma solicitação recíproca
perguntando à outra parte se também quer compartilhar; sem código; priorizar
performance (resolvido com `Promise.all` nas listagens e um `UNIQUE KEY`
que torna "solicitar novamente" um `UPDATE` idempotente em vez de duplicar
linha). **Lição reforçada**: em domínio de privacidade central do projeto,
perguntar e aceitar a resposta livre do usuário como spec final rende um
desenho mais preciso do que qualquer conjunto de opções que eu poderia ter
adivinhado.

**Modelagem**: uma única tabela `convites`, diferenciada por `tipo`
(`convite` manual vs. `solicitacao_reciproca` automática), porque as duas
compartilham a mesma semântica de idempotência de reenvio. Anti-enumeração
(RN-VINCULO-004) estendida por decisão própria ao estado de bloqueio —
registrado como tal no plano, não como pedido explícito.

**Correção pós-revisão de segurança (achado real, não falso-positivo)**: o
Security Specialist (subagente Sonnet independente) encontrou que
`enviarConvite` vazava, de forma pontual mas real, se o email de destino já
tinha conta/vínculo ativo — a mensagem de retorno era diferente ("Vocês já
têm esse vínculo." em vez de "Convite enviado.") e o número de consultas ao
banco também variava entre os ramos "email sem conta" e "email com conta".
Isso violava a letra da própria RN-VINCULO-004 ("nem mensagem, nem tempo,
nem side-effect pode revelar"). **Lição**: anti-enumeração não é só "mesma
mensagem de erro" — também é "mesmo número/forma de operações de banco" em
todos os ramos, porque a diferença de trabalho realizado é, em si, um canal
observável (timing). Corrigido unificando a mensagem de sucesso sempre para
"Convite enviado." e usando uma conta-sentinela (`0`, que nunca corresponde
a um ID real) para que as consultas de bloqueio/vínculo sempre rodem com a
mesma forma, exista ou não a conta de destino. Teste de regressão adicionado
comparando mensagem e contagem de chamadas entre os três cenários (sem
conta, com conta sem vínculo, com conta e vínculo ativo) — sem esse tipo de
teste, uma reintrodução futura do mesmo bug (ex.: um `if` adicionado "só
para um caso especial") passaria despercebida pela suíte.

O Validator (também Sonnet, independente) rejeitou na mesma rodada por
lacunas de teste, não de lógica: faltava cobrir o caminho feliz de
`bloquearConta`/`desbloquear` e, mais importante, um teste de regressão
para a direcionalidade de `listarVinculos` (que "vejo" vem da query filtrada
por `observer_conta_id` e "meVeem" por `sharer_conta_id`) — apontou
corretamente que essa é a regra não-negociável do projeto (RN-VINCULO-001) e
que, sem teste, uma troca futura das duas queries (erro fácil de
copiar/colar invertido) quebraria a privacidade direcional sem acusar em
nenhum lugar. Os três casos foram adicionados.

## Aprendizados do fluxo multiagente

- Na revisão da Fase 1, o subagente Tester reportou `REJECTED` (lint, typecheck,
  teste e build todos falhando), mas ao rodar os mesmos 4 comandos
  diretamente logo em seguida, todos passaram limpos. Causa provável:
  execução concorrente com os outros subagentes de revisão sobre o mesmo
  `node_modules`/cache, ou um erro transitório do próprio subagente. Lição:
  um veredito `REJECTED` de teste automatizado não dispensa reproduzir o erro
  você mesmo antes de "corrigir" algo que pode já estar funcionando — evita
  retrabalho em cima de um relato de teste incorreto.
- O Security Specialist encontrou um problema real: `.gitignore` só cobria
  `.env.local`/`.env.*.local`/`.env.production.local`, não um padrão genérico
  — variantes como `.env.production` (sem `.local`) vazariam para o Git.
  Corrigido para `.env*` + `!.env.example`.

## Infraestrutura real confirmada

- O MySQL provisionado na Hostinger para este projeto expõe host `127.0.0.1`
  (confirmado pelo usuário no hPanel, 2026-12-25) — só é alcançável de dentro
  do próprio servidor Hostinger. Desenvolvimento local e CI **não** têm como
  testar contra esse banco real; continuam mockando `lib/db.ts`. O primeiro
  teste contra o banco real só acontece depois do deploy, rodando na própria
  Hostinger.
- Confirmado: o hPanel expõe campos separados (host/porta/banco/usuário), não
  uma `DATABASE_URL` única — o padrão `MYSQL_HOST`/`MYSQL_PORT`/
  `MYSQL_DATABASE`/`MYSQL_USER`/`MYSQL_PASSWORD` já adotado (ADR-005) é o
  correto para este provedor, não precisa mudar.

## Armadilhas de ambiente

- O usuário trabalha no Windows (não macOS) — builds iOS do app nativo
  precisam passar por EAS Build (nuvem), nunca assumir Xcode local disponível.
- A pasta do projeto estava vazia e fora de um repositório Git até a Fase 1 —
  não presumir histórico anterior.
- Nenhum remote Git configurado ainda — não tentar `git push` sem perguntar
  primeiro para onde.
- **phpMyAdmin da Hostinger rejeita `CHECK (...)` sem nome** (editor de SQL
  acusou "caractere inesperado não pode ser usado como nome de coluna" nas
  linhas de `CHECK` de `db/migrations/003-vinculos.sql`, antes mesmo de
  rodar contra o banco) — provavelmente o linter client-side do próprio
  phpMyAdmin (CodeMirror), não o MySQL/MariaDB do servidor em si, mas como
  nenhuma migração deste projeto roda localmente contra o banco real
  (ver "Infraestrutura real confirmada"), o único jeito de validar uma
  migração nova é colar no editor do phpMyAdmin — então esse linter conta
  como gate real. **Lição**: sempre nomear constraints de `CHECK` nas
  migrações deste projeto (`CONSTRAINT nome CHECK (...)`, nunca `CHECK (...)`
  solto), mesmo quando o nome não é estritamente necessário para a lógica.

## Correções pós-deploy a partir de testes reais em produção (2026-12-26)

O usuário testou o site real com duas contas Google (`phenriquemachado26
@gmail.com` admin, `phenriquemachado26projetos@gmail.com` segunda conta) e
reportou bugs em mensagens curtas e sucessivas. Dois deles exigiram
diagnóstico cuidadoso antes de corrigir.

**Botões de vínculo "sem efeito" — na verdade dois bugs diferentes, não um.**
O primeiro relato ("clico em Aceitar e nada acontece, nem um piscar da
página") parecia, à primeira vista, o mesmo tipo de bug já visto nesta fase
(deploy publicando artefato velho sem assets estáticos). Antes de assumir
isso, verifiquei via `curl` que o HTML e os chunks JS do deploy atual
respondiam HTTP 200 — descartando essa hipótese. Só depois de perguntar
(`AskUserQuestion`, duas rodadas) e o usuário confirmar que **o vínculo
realmente tinha sido criado** ("está até vinculado... e não aparece em
configurações") ficou claro que a mutação sempre funcionou — o problema era
puramente de UI não atualizar sem F5. **Causa raiz (lição de Next.js não
óbvia)**: uma Server Action chamada de `<form action={...}>` que só muda
dados no banco não garante, por si só, que o Router Cache do **cliente**
descarte a cópia já renderizada da página — mesmo numa rota com `export
const dynamic = "force-dynamic"` (que só garante frescor no servidor a cada
request, não invalida o cache do navegador depois de um form submit). É
preciso chamar `revalidatePath(caminho, tipo)` explicitamente dentro da
própria Server Action, após a mutação ter sucesso. Usei `tipo: "layout"` em
vez do padrão `"page"` porque isso também invalida o layout raiz
compartilhado — e com ele o badge de convites pendentes do menu
(`contarConvitesPendentes`), sem precisar de uma segunda chamada. **Lição
geral**: sempre que um botão "parece sem efeito" numa Server Action que muda
dado e fica numa página renderizada no servidor, suspeitar primeiro de
`revalidatePath` ausente antes de qualquer outra hipótese — é barato de
checar (grep pela chamada) e o sintoma (mutação funciona, UI não reflete até
F5) é bem específico.

**`revalidatePath` quebra teste Vitest fora de um request real.** Ao chamar
`revalidatePath` dentro de funções testadas por `tests/unit/vinculos.test.ts`
e `tests/unit/permissoes-acao.test.ts`, 7 testes passaram a falhar com
`Invariant: static generation store missing` — porque a função depende de um
contexto de request real do Next.js (`async_hooks`) que não existe rodando
puro no Vitest. Corrigido mockando o módulo inteiro:
`vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))`.

**`/configuracoes` escondendo contas já liberadas era um bug de verdade, não
só falta de atualização.** Ao investigar o relato acima, descobri que
`listarContasPendentes()` filtrava `WHERE p.habilitada = false` — então uma
conta com as três permissões já ligadas simplesmente desaparecia da tela do
admin. Isso contradizia diretamente RN-PERM-008 ("administradores gerenciam
acessos de todos os usuários, sem exceção"), já confirmada pelo usuário
antes. Renomeado para `listarTodasContas()`, sem filtro, com um selo
"Aguardando liberação" por conta pendente em vez de omitir as liberadas.

**Outras três correções pedidas/relatadas na mesma leva, sem ambiguidade,
sem precisar de investigação:**
- Sidebar ganhou filtro por permissão (RN-PERM-009) — pedido direto do
  usuário ("se a pessoa não tem acesso, nem precisa exibir no menu").
- `sairAction` ganhou `signOut({ redirectTo: "/" })` — sem isso, o NextAuth
  volta para a página de onde o logout foi chamado (o usuário saiu de
  `/pessoas` e caiu na tela "Faça login" de `/pessoas`, não na Home).
- Google OAuth ganhou `authorization: { params: { prompt: "select_account" }
  }` no provider — sem isso, clicar em "Entrar" reloga direto na última
  conta Google usada no navegador, sem oferecer o seletor de conta,
  atrapalhando testar com duas contas.

## Pedido recusado após parar e perguntar: promoção de admin pela interface (2026-12-26)

O usuário pediu, junto com uma melhoria de busca/accordion em Configurações,
que fosse possível alterar o papel de uma conta (usuario ↔ admin) direto
pela interface. Antes de implementar, parei para checar `docs/RegrasNegocio.md`
e encontrei RN-AUTH-007 (`confirmada`): "Promoção só acontece pelo script
manual `scripts/provisionar-admin.mjs`... nunca pelo fluxo de login" — o
pedido contradizia essa regra diretamente (mandato explícito de
`~/.claude/CLAUDE.md`: parar e perguntar quando um pedido contradiz regra
confirmada, nunca implementar silenciosamente). Perguntei via
`AskUserQuestion` com três decisões empacotadas (confirmar a mudança de
regra; o que fazer com as permissões ao rebaixar um admin; travar o
rebaixamento do último admin). **O usuário recusou a primeira pergunta** —
optou por manter RN-AUTH-007 como está, só o script promove. Resultado:
essa parte do pedido foi corretamente abandonada sem nenhuma linha de
código escrita, e só a segunda parte (busca + accordion, sem impacto de
autorização) foi implementada. **Lição reforçada**: o protocolo de "parar e
perguntar antes de contradizer regra confirmada" não é burocracia — aqui
evitou implementar (e precisar reverter) uma mudança de superfície de
ataque de autorização que o usuário, no fim, não queria.

## Fase 5 (Mapa): decisões de arquitetura confirmadas antes de implementar (2026-12-26)

`docs/Arquitetura.md` já registrava "provedor de mapa a definir (Fase 5)" —
em vez de escolher sozinho, usei `AskUserQuestion` para confirmar quatro
decisões antes de escrever qualquer código: provedor de mapa (Leaflet +
OpenStreetMap, gratuito, venceu Google Maps/Mapbox por não exigir chave de
API nem ter custo por carregamento), mecanismo de "tempo real" (polling
periódico no cliente, já que a Hostinger via Phusion Passenger não tem
infra de conexão persistente e nenhuma outra parte do projeto usa
WebSocket/SSE), escopo (só web nesta entrega — app nativo seguiria scaffold
vazio) e comportamento ao pausar o compartilhamento (apagar a posição
salva, não só marcar como inativa). Todas as quatro foram confirmadas como
recomendado. Registradas como ADR-016 e RN-MAPA-004/005.

**Gotcha técnico (Leaflet + Next.js App Router + webpack)**:

1. Leaflet acessa `window`/`document` na importação do próprio módulo —
   quebra o build/SSR com `window is not defined` se o componente que
   importa `react-leaflet` for renderizado no servidor. Next.js App Router
   permite `next/dynamic(..., { ssr: false })` só a partir de um **Client
   Component**, nunca diretamente de um Server Component — por isso o mapa
   ficou em dois arquivos: `MapaVinculos.tsx` (o mapa de verdade) e
   `MapaVinculosClient.tsx` (wrapper `"use client"` que faz o `dynamic`
   import com `ssr: false`), nunca importado diretamente por
   `app/mapa/page.tsx` (Server Component).
2. Os ícones padrão de marcador do Leaflet (`marker-icon.png` etc.) usam
   caminhos relativos que não resolvem depois do bundling do webpack —
   bug conhecido da biblioteca com qualquer bundler moderno, não específico
   deste projeto. Mitigado apontando `L.Icon.Default` para URLs do CDN
   (`unpkg.com/leaflet@<versão instalada>/dist/images/...`) em vez de tentar
   resolver os assets locais.

Build (`next build --webpack`) e `npm run dev` confirmados sem erro depois
dessas duas mitigações; teste visual completo do mapa em produção (login
Google real + GPS real) não foi possível localmente — mesma limitação já
documentada (`docs/Infraestrutura.md`: MySQL da Hostinger é loopback-only,
testes locais sempre mockam `lib/db.ts`).

## Continuidade entre ferramentas (Claude Code ↔ Codex)

O usuário alterna entre este ambiente e outra ferramenta ("Codex") para
desenvolver o mesmo projeto. Antes de considerar uma tarefa concluída em
qualquer uma das duas pontas, atualizar `docs/Progresso.md` (o que foi feito,
o que falta) e esta `docs/Memoria.md` (decisões/armadilhas não óbvias) o
suficiente para a outra ferramenta retomar sem perder contexto.

## Histórico

- 2026-12-25 — Criação do documento na Fase 1.
- 2026-12-26 — Fase 3: decisão sobre escopo do bypass de admin (confirmada
  via `AskUserQuestion`) e padrão técnico de ocultar `Header` só na rota `/`
  registrados.
- 2026-12-26 — Incidente do primeiro login real em produção: cascata de 3
  variáveis de ambiente erradas (`AUTH_URL`, depois `MYSQL_USER`/
  `MYSQL_HOST`, depois `MYSQL_DATABASE`) por terem sido copiadas do
  `.env.local` (que usa placeholders de propósito); exposição acidental de
  senha do MySQL em chat (tratada como comprometida); bug de UX do `Header`
  ficando oculto mesmo para usuário autenticado, corrigido.
- 2026-12-26 — Navegação lateral + header de identidade + Visão Geral:
  mecanismo de ocultar Header por rota substituído por decisão única em
  `layout.tsx` (shell por sessão); self-heal de permissões do admin no
  banco (RN-PERM-007); logout extraído para Server Action própria; typo do
  pedido do usuário no catálogo de avatares interpretado e registrado;
  observações não bloqueantes do Validator/Security Specialist registradas
  como sugestões futuras.
- 2026-12-26 — Bug visto em produção logo após o deploy: `/` mostrava a
  tela de marca/login duplicada dentro do novo shell para quem já estava
  logado; corrigido com `redirect("/visao-geral")` em `app/page.tsx`.
- 2026-12-26 — Fase 4 (Vínculos): desenho confirmado via `AskUserQuestion`
  (convite por email, reciprocidade automática, sem código); anti-
  enumeração em `enviarConvite` corrigida após achado real do Security
  Specialist (mensagem e contagem de consultas variavam conforme a conta de
  destino existia); Validator pediu testes de caminho feliz de bloqueio e,
  principalmente, de regressão para a direcionalidade de `listarVinculos`
  (RN-VINCULO-001) — ambos adicionados.
- 2026-12-26 — Correção pós-push: usuário reportou 5 erros ao colar
  `003-vinculos.sql` no editor SQL do phpMyAdmin, todos nas linhas de
  `CHECK (...)` sem nome; corrigido nomeando as três constraints
  (`CONSTRAINT chk_... CHECK (...)`).
- 2026-12-26 — Correções pós-deploy a partir de testes reais do usuário com
  duas contas Google: diagnóstico do "sem efeito" nos botões de vínculo
  (descartado deploy velho via `curl`, confirmado via `AskUserQuestion` que a
  mutação sempre funcionava) levou à lição do `revalidatePath` ausente após
  Server Action chamada de `<form action>`; `/configuracoes` escondia contas
  já liberadas (bug real, RN-PERM-008); Sidebar passa a filtrar por
  permissão (RN-PERM-009); logout e seletor de conta Google corrigidos.
- 2026-12-26 — Pedido de promover/rebaixar admin pela interface recusado
  pelo usuário depois de eu parar e perguntar (contradizia RN-AUTH-007
  confirmada); só a parte de busca + accordion em Configurações
  (RN-PERM-010) foi implementada.
- 2026-12-26 — Fase 5 (Mapa): decisões de arquitetura (Leaflet/OpenStreetMap,
  polling, escopo só web, apagar posição ao pausar) confirmadas via
  `AskUserQuestion` antes de implementar; gotcha de SSR/ícones do Leaflet
  com webpack registrado.
# Nota de continuidade — app móvel (2026-12-28)

O repositório é exclusivamente CírculoApp e não tem relação com “Meu Amigo
José”. O scaffold Expo foi substituído por rotas nativas e API Bearer. Expo SDK
52 requer React 18 (não React 19); os assets antigos referenciados não existiam,
então foram removidos do config. Background location Android requer foreground
service e permissões explícitas. O OAuth Android precisa do SHA-1 da chave EAS;
não fixar valores vazios como se a configuração estivesse concluída. Build APK
em EAS não pode iniciar sem sessão e projectId.

