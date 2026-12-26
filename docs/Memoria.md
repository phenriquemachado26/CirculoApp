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

## Continuidade entre ferramentas (Claude Code ↔ Codex)

O usuário alterna entre este ambiente e outra ferramenta ("Codex") para
desenvolver o mesmo projeto. Antes de considerar uma tarefa concluída em
qualquer uma das duas pontas, atualizar `docs/Progresso.md` (o que foi feito,
o que falta) e esta `docs/Memoria.md` (decisões/armadilhas não óbvias) o
suficiente para a outra ferramenta retomar sem perder contexto.

## Histórico

- 2026-12-25 — Criação do documento na Fase 1.
