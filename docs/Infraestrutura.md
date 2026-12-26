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
`AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_URL`. Nunca commitar valores reais
— apenas `.env.example` com nomes de variável, sem valores. `AUTH_SECRET` é
obrigatório mesmo em desenvolvimento (o NextAuth lança erro sem ele).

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
  campos opcionais `nome_exibicao`/`apelido`/`avatar_slug`). **Pendência do
  usuário**: aplicar esta migração contra o MySQL de produção da Hostinger —
  não executável por mim, que não tenho acesso ao host `127.0.0.1`
  (loopback-only, ver seção "Ambientes"). Rodar o `.sql` via phpMyAdmin do
  hPanel ou terminal/SSH, se disponível, antes do primeiro uso real do
  formulário de perfil em produção.

## Provisionamento do administrador inicial

`node scripts/provisionar-admin.mjs --email=<email>` — rodado manualmente,
nunca pelo fluxo de login. Requer acesso às variáveis `MYSQL_*` do ambiente
alvo (local ou produção). Ver `docs/Auth.md` para o procedimento completo.

**Pendência da Fase 3**: promover `phenriquemachado26@gmail.com` a admin em
produção. Pré-requisito: essa conta precisa ter feito login pelo menos uma
vez no site publicado (o script só promove conta que já existe — RN-AUTH-007).
Como não tenho acesso ao MySQL de produção (host loopback-only), este passo
é do usuário: rodar `node scripts/provisionar-admin.mjs
--email=phenriquemachado26@gmail.com` com as variáveis `MYSQL_*` de produção
no ambiente (ex.: via terminal/SSH da Hostinger, se disponível) depois desse
primeiro login.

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

Scaffold Expo vazio nesta fase. Build via EAS (cloud), sem depender de macOS
local. Nenhuma conta Apple Developer / Google Play configurada ainda — ver
ADR-004 em `docs/Arquitetura.md` para os custos e riscos envolvidos.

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
