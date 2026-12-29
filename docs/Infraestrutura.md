# Infraestrutura — CírculoApp

## Hospedagem

- Provedor: Hostinger, mesma conta usada pelo projeto "Meu Amigo José".
- Recurso: "app Node.js" via hPanel (Phusion Passenger) — sem Docker.
- Domínio/subdomínio: domínio temporário da Hostinger observado em uso pelo
  usuário (2026-12-26): `metric-deeppink-squid-10.hostingersite.com`. Domínio
  definitivo ainda não confirmado.
- Plano Hostinger exato (compartilhado vs. Business): assumido igual ao de
  "Meu Amigo José" por instrução do usuário; não há confirmação textual do
  nome exato do plano — reconfirmar antes do primeiro deploy real.

## Ambientes

**Confirmado pelo usuário em 2026-12-26: não há ambiente de desenvolvimento/
teste/homologação separado** — só o ambiente real (produção), mesmo padrão
do projeto irmão "Meu Amigo José". `npm run dev` local roda a aplicação, mas
sem acesso ao banco MySQL real (host `127.0.0.1` da Hostinger é
loopback-only, inacessível do PC de desenvolvimento) — testes que dependem
do banco mockam `lib/db.ts`.

**A Hostinger tem integração Git configurada**: todo `git push` para `main`
dispara automaticamente `npm install` + `npm run build` + deploy real em
`metric-deeppink-squid-10.hostingersite.com` (confirmado por log de build
real repassado pelo usuário em 2026-12-26). **`git push` para `main` é o
deploy em produção** — não existe mais um gate de "só GitHub" separado do
deploy. Ver ADR-010 em `docs/Arquitetura.md` e a seção "Publicação" em
`CLAUDE.md` para o checklist de verificação reforçado antes de cada push.

## Build e entrypoint

- `next build --webpack` gera saída `output: "standalone"` em `.next/standalone`.
- **`output: "standalone"` não copia `public/` nem `.next/static` para dentro
  de `.next/standalone` automaticamente** — por isso o script `build` roda
  `next build --webpack && node scripts/preparar-deploy.mjs`, que valida os
  artefatos essenciais do Next (`BUILD_ID`, `routes-manifest.json`,
  `required-server-files.json`, `standalone/server.js`) e copia `public/` e
  `.next/static` para dentro de `.next/standalone` (mesmo padrão já usado em
  "Meu Amigo José"). **Sem esse passo, o deploy sobe e responde, mas sem CSS
  nem JS** — a página carrega como HTML puro sem estilo nenhum (bug real
  encontrado em produção na Fase 2, ver `docs/Memoria.md`).
- `server.js` na raiz é o entrypoint exigido pelo Phusion Passenger — carrega
  variáveis de ambiente via `@next/env` e delega para
  `.next/standalone/server.js`.
- `npm start` roda `node server.js` (simula localmente o comportamento do
  hPanel).
- **O que subir para a Hostinger**: o conteúdo de `.next/standalone/` (que já
  inclui `public/` e `.next/static/` após o `npm run build`), mais `server.js`
  na raiz e o `node_modules` de produção (ou rodar `npm install --omit=dev`
  no próprio servidor). Não basta subir só `.next/standalone/server.js`.

## Variáveis de ambiente

A partir da Fase 2 (replicando o padrão de "Meu Amigo José"): `MYSQL_HOST`,
`MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `AUTH_SECRET`,
`AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_GOOGLE_ANDROID_ID` (OAuth nativo),
`AUTH_URL`. Nunca commitar valores reais
— apenas `.env.example` com nomes de variável, sem valores. `AUTH_SECRET` é
obrigatório mesmo em desenvolvimento (o NextAuth lança erro sem ele).

**Atenção (incidente real, 2026-12-26)**: `.env.local` deste projeto usa,
de propósito, valores de placeholder para `AUTH_URL` (`http://localhost:3000`)
e para `MYSQL_*` (host/usuário/banco fictícios — o MySQL real da Hostinger é
loopback-only e inacessível do PC de dev, então esses valores nunca
importaram localmente). **Nunca copiar o `.env.local` inteiro para o painel
de variáveis de ambiente de produção da Hostinger** — isso já causou uma
cascata real de falhas de login (AUTH_URL apontando pro localhost do
visitante, depois MySQL autenticando como `root`@`localhost`, depois banco
`circuloapp_test` inexistente) até cada variável ser substituída pelo valor
real de produção uma a uma. Em produção, `AUTH_URL` deve ser o domínio
público do site e os `MYSQL_*` devem ser os valores reais mostrados no
hPanel (Bancos de dados → MySQL), nunca os do `.env.local`. Detalhes
completos do diagnóstico em `docs/Memoria.md`.

Pendência do usuário antes de testar localmente ou publicar a Fase 2: criar
um projeto no Google Cloud Console (tela de consentimento OAuth + credencial
"Web application", com `AUTH_URL`/callback configurados) e uma instância
MySQL (local para dev, Hostinger para produção) e preencher essas variáveis
em `.env.local` (nunca versionado).

## Banco de dados

- Migração inicial: `db/migrations/001-contas-permissoes-auditoria.sql` —
  roda manualmente contra o MySQL (local ou Hostinger) antes do primeiro
  login funcionar de verdade. Não há ferramenta de migração automática ainda
  (avaliar se vale a pena introduzir uma a partir da Fase 4, quando o número
  de migrações crescer).
- Migração da Fase 3: `db/migrations/002-perfis.sql` — cria a tabela
  `perfis` (uma linha por conta, `conta_id` como PK/FK para `contas.id`,
  campos opcionais `nome_exibicao`/`apelido`/`avatar_slug`). **Aplicada em
  produção (2026-12-26)**: usuário rodou via phpMyAdmin do hPanel; tabela
  confirmada existente (vazia até o primeiro uso do formulário de perfil).
- Migração da Fase 4: `db/migrations/003-vinculos.sql` — `convites`,
  `vinculos`, `bloqueios`. Constraints `CHECK` nomeadas explicitamente
  (`CONSTRAINT chk_... CHECK (...)`), nunca soltas — o editor SQL do
  phpMyAdmin rejeita `CHECK (...)` sem nome (ver `docs/Memoria.md`).
  **Aplicada em produção (confirmado pelo usuário em 2026-12-26)**.
- Migração da Fase 5: `db/migrations/004-localizacao.sql` — tabela
  `localizacoes` (uma linha por conta `conta_id` PK/FK, `latitude`,
  `longitude`, `precisao` opcional, `atualizado_em`). Ausência de linha =
  conta não está compartilhando localização agora (RN-MAPA-001/004).
  **Aplicada em produção (confirmado pelo usuário em 2026-12-26)** — `/mapa`
  já pode funcionar de verdade em produção.

## Provisionamento do administrador inicial

`node scripts/provisionar-admin.mjs --email=<email>` — rodado manualmente,
nunca pelo fluxo de login. Requer acesso às variáveis `MYSQL_*` do ambiente
alvo (local ou produção). Ver `docs/Auth.md` para o procedimento completo.

**Resolvido (2026-12-26)**: `phenriquemachado26@gmail.com` já fez o primeiro
login real em produção e a sessão já mostra `papel: admin` — a promoção já
havia sido feita (não foi necessária ação extra nesta tarefa).

## CI

GitHub Actions (`.github/workflows/ci.yml`): lint, typecheck, test, build —
roda em cada push/PR. Não faz deploy (deploy é manual e exige autorização
explícita por publicação, conforme `CLAUDE.md`).

## Deploy

Deploy real feito pelo próprio usuário (fora do escopo desta sessão — ver
`CLAUDE.md`, seção "Publicação"), em `metric-deeppink-squid-10.hostingersite.com`.

### Bug encontrado em produção (2026-12-26): página sem CSS/JS

**Sintoma relatado pelo usuário**: o site publicado carregava o HTML (texto,
links, "Entrar com Google" visível), mas sem nenhum estilo — página toda em
texto puro, sem Tailwind/shadcn aplicado.

**Causa**: `output: "standalone"` do Next.js não copia `public/` nem
`.next/static` para dentro de `.next/standalone` automaticamente — e o script
`build` do projeto ainda era só `next build --webpack`, sem o passo de cópia.
No deploy, `.next/standalone/.next/static` não existia, então toda
requisição a `/_next/static/css/*.css` e `/_next/static/chunks/*.js` voltava
404 — o servidor respondia, a página renderizava, mas sem nenhum asset.

**Correção**: criado `scripts/preparar-deploy.mjs` (mesmo padrão já usado em
"Meu Amigo José") e `build` passou a ser
`next build --webpack && node scripts/preparar-deploy.mjs`. O script valida
os artefatos essenciais (`BUILD_ID`, `routes-manifest.json`,
`required-server-files.json`, `standalone/server.js`) e copia `public/` e
`.next/static` para dentro de `.next/standalone`. Validado localmente: após
`npm run build`, `.next/standalone/public` e `.next/standalone/.next/static`
passaram a existir; `npm start` + `curl` confirmaram `/_next/static/css/*.css`
retornando HTTP 200 (antes do fix, retornaria 404).

**Atualização (2026-12-26): esse fix sozinho não resolveu.** O usuário
republicou e o site continuou sem estilo. Investigação mais profunda
(inspecionar o CONTEÚDO do CSS servido, não só o status HTTP) achou a causa
real: faltava `postcss.config.mjs` na raiz — sem ele, o webpack do Next.js
nunca carrega o plugin `@tailwindcss/postcss`, e todo `@import
"tailwindcss"`/`@apply` do projeto ficava como texto cru no CSS final (HTTP
200, build sem erro, mas CSS inválido — o navegador ignora `@apply` por não
ser CSS de verdade). Faltava também um bloco `@theme inline` em
`app/globals.css` mapeando os tokens de cor do shadcn/ui (`--background`,
`--border` etc.) para o Tailwind v4, que não lê mais `tailwind.config.js`
para isso. Os dois corrigidos — ver `docs/Memoria.md` para a investigação
completa e `docs/Arquitetura.md` (ADR-009, correção) para a conclusão
anterior incompleta que isso substitui.

**Pendência do usuário**: gerar um novo build e repetir o processo de subir
para a Hostinger — o código corrigido está em `main`, mas o artefato
publicado atualmente na Hostinger ainda é de antes deste fix.

### Procedimento de deploy

1. Confirmação de domínio/subdomínio definitivo (ainda pendente — hoje usa
   domínio temporário da Hostinger).
2. Confirmação do plano Hostinger exato.
3. Autorização explícita do usuário para o escopo específico de publicação
   (commit → push → deploy), com resumo do diff e plano de rollback.
4. `npm run build` gera `.next/standalone` já com `public/` e `.next/static`
   copiados (ver acima) — é esse diretório, junto com `server.js` na raiz,
   que deve ser publicado.

## App nativo (mobile/)

App Expo implementado; bundle Android local verificado. Build via EAS (cloud),
sem depender de macOS local. Nenhuma conta Apple Developer /
Google Play configurada ainda — ver ADR-004 em `docs/Arquitetura.md` para
os custos e riscos envolvidos.

**Decisão da Fase 6 (2026-12-26)**: nenhuma loja por enquanto — só Android,
distribuído manualmente. `eas build --platform android --profile preview`
gera um `.apk` instalável direto (sem precisar do `.aab` exigido pela Play
Store nem de conta Google Play Developer); o `.apk` baixado do link do EAS
Build é compartilhado por WhatsApp com o grupo de teste. Pasta
`releases/android/<versão>/` guarda o `.apk` de cada versão (fora do Git,
`.gitignore`) e um `README.txt` simples com o que mudou — ver
`releases/android/README.md` para a convenção completa. iOS segue fora de
escopo (sem caminho de instalação sem conta Apple Developer Program).

**Atualização in-place sem desinstalar (2026-12-26)**: para que o link do
`.apk` de uma versão nova atualize por cima da anterior no aparelho (sem
o usuário de teste precisar desinstalar), três coisas têm que se manter
estáveis entre builds: mesmo `package` (`com.circuloapp.mobile`, fixo em
`mobile/app.json`), mesma assinatura/keystore (nunca resetar credenciais
Android via `eas credentials`) e `versionCode` sempre crescente (usar
`"appVersionSource": "local"` em `eas.json` e aumentar `android.versionCode`
em `mobile/app.json` a cada release).
Detalhe completo em `releases/android/README.md`.

## Histórico

- 2026-12-25 — Criação do documento na Fase 1 (gatilho: `server.js`, build e
  preparo de deploy).
- 2026-12-25 — Fase 2: novas variáveis de ambiente (MySQL + NextAuth),
  migração inicial do banco e script de provisionamento do admin.
- 2026-12-26 — Bug de produção (CSS/JS ausentes no deploy real): adicionado
  `scripts/preparar-deploy.mjs` e passo de cópia de `public`/`.next/static`
  para `.next/standalone` no script `build`; domínio temporário da Hostinger
  registrado.
- 2026-12-26 — Causa raiz real do CSS não compilado encontrada e corrigida:
  `postcss.config.mjs` ausente + tokens de cor sem `@theme` em
  `app/globals.css`.
- 2026-12-26 — Confirmado: sem ambiente de teste separado; `git push` para
  `main` é o deploy real (integração Git da Hostinger).
- 2026-12-26 — Fase 3: nova migração `db/migrations/002-perfis.sql` (tabela
  `perfis`); documentado o passo manual pendente do usuário (aplicar a
  migração e promover `phenriquemachado26@gmail.com` a admin em produção).
- 2026-12-26 — Primeiro login real em produção: migração aplicada e admin
  confirmados; registrado o alerta sobre nunca copiar `.env.local` inteiro
  para o painel de produção (`AUTH_URL`/`MYSQL_*` são placeholders locais).
- 2026-12-26 — Fase 4: migração `003-vinculos.sql` documentada (constraints
  `CHECK` nomeadas, obrigatório para o editor SQL do phpMyAdmin). Fase 5:
  nova migração `004-localizacao.sql` (tabela `localizacoes`), ainda não
  aplicada em produção.
- 2026-12-26 — Fase 6: escopo restrito a Android (WhatsApp, sem loja) e
  convenção `releases/android/<versão>/` documentadas; requisito de
  atualização in-place (mesmo `package`, mesma assinatura, `versionCode`
  crescente) registrado para quando o build real existir.
- 2026-12-26 — Fase 6: decisão de distribuição só Android via APK
  (`releases/android/`), sem submissão a loja por enquanto; `.apk` fora do
  Git, `README.txt` por versão como changelog simples.
- 2026-12-26 — Confirmado pelo usuário: migrações `003-vinculos.sql` e
  `004-localizacao.sql` já aplicadas em produção (removida a pendência de
  confirmação registrada anteriormente).
- 2026-12-29 — Migração `005-historico-localizacao.sql` aplicada em produção
  para a aba Pesquisa: guarda pontos com deslocamento mínimo de 30 m, indexa
  por conta e horário e remove registros com mais de sete dias durante os
  envios ativos.
- 2026-12-29 — Conexões da aplicação com MySQL usam UTC explicitamente; o
  app converte os instantes para o fuso local ao exibir horários.
- 2026-12-29 — API do histórico converte coordenadas DECIMAL para números
  antes de enviar ao mapa; WebViews usam origem e User-Agent identificados
  para as solicitações de tiles do OpenStreetMap.
# App Android e build de teste

O cliente nativo está em `mobile/`, Expo SDK 52 / React Native. `mobile/eas.json`
configura perfil `preview` para APK interno e `mobile/package.json` oferece
`npm run build:android` via EAS CLI. Conta Expo existente e projeto gratuito
`phenriquemachado26/circuloapp` criado; o ID configurado é
`db66ae28-78d4-4aac-afdd-f52d9c3e5e2c`. O plano Free inclui até 15 builds
Android mensais. A chave de assinatura gerenciada pelo EAS foi criada e deve
ser preservada entre atualizações. Client ID OAuth Android criado para
`com.circuloapp.mobile` e SHA-1
`EA:3D:46:F0:59:4B:33:85:B8:A2:85:D2:B4:11:28:FC:C1:D6:41:EC`; ambos os IDs
públicos estão em `mobile/app.json`. `AUTH_GOOGLE_ANDROID_ID` foi cadastrado
no ambiente da Hostinger para o backend aceitar o público Android; o serviço
reiniciou. O URL API de produção está em `extra.apiUrl`.

Build EAS `1.0.2`: `f92258c4-ad19-454c-8f3b-d70d9aed839b` (`versionCode 3`),
APK em `releases/android/V01.0.2/CirculoApp-V01.0.2.apk`. A versão usa login
Google nativo, após o fluxo por redirecionamento retornar `invalid_request` no
Android. O seletor Google abriu no moto g(8) power. OAuth está em modo de teste;
contas de teste precisam estar adicionadas à tela de consentimento Google.
Não há chaves privadas ou segredos de servidor gravados no repositório.

