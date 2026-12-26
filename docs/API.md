# API — CírculoApp

## Autenticação

- `GET/POST /api/auth/[...nextauth]` — rotas padrão do NextAuth.js (sign-in,
  callback, sign-out, sessão). Não documentadas endpoint a endpoint aqui;
  seguem o contrato padrão do NextAuth.js v5.

## Server Actions (não são rotas HTTP próprias, mas são a "API" real desta fase)

Todas derivam o ator da sessão do servidor (nunca de um id enviado pelo
cliente) e verificam autorização por objeto a cada chamada (RN-PERM-002).

### `listarContasPendentes()` — `lib/actions/permissoes.ts`

- Acesso: só `papel = admin`.
- Retorna: lista paginada de contas com pelo menos uma permissão desligada,
  para o destaque de pendências do painel admin.
- Erro: `403` (como exceção tratada) se quem chama não é admin — checado no
  servidor, não só escondido na UI.

### `atualizarPermissao(contaId, funcionalidade, habilitada)` — `lib/actions/permissoes.ts`

- Acesso: só `papel = admin`.
- Efeito: atualiza `permissoes.habilitada` para a conta-alvo, grava
  `responsavel_id` = id de quem chamou, grava linha em `auditoria`.
- Validação: `funcionalidade` restrita ao enum (`perfil`, `vinculos`,
  `mapa`) — nunca aceita valor arbitrário do cliente sem checar contra o
  enum do banco.
- Revogação tem efeito imediato na próxima checagem de permissão (não há
  cache a invalidar, porque nunca existiu cache — ver ADR-007).

### `obterPerfil()` — `lib/actions/perfil.ts`

- Acesso: qualquer conta autenticada.
- Retorna: o perfil (`nome_exibicao`, `apelido`, `avatar_slug`) da **própria**
  conta (`session.user.contaId`), ou `null` se ainda não existe linha.
  Nunca aceita um `contaId` de outra conta — não há parâmetro para isso
  (RN-PERFIL-005).
- Erro: lança `"Não autenticado"` se chamado sem sessão.

### `atualizarPerfil({ nomeExibicao?, apelido?, avatarSlug? })` — `lib/actions/perfil.ts`

- Acesso: qualquer conta autenticada; sempre grava na própria conta
  (`session.user.contaId`, nunca de input do cliente — RN-PERFIL-005).
- Validação: `nomeExibicao` ≤ 100 caracteres, `apelido` ≤ 50 caracteres,
  `avatarSlug` restrito ao enum `AV01`-`AV15` (`lib/perfil/avatares.ts`).
  Todos os campos são opcionais; salvar vazio é aceito (RN-PERFIL-001).
- Retorno: `{ sucesso: true }` ou `{ sucesso: false, erros?: {...},
  erroGeral?: string }` — nunca expõe erro de SQL/driver ao cliente (detalhe
  completo só em `console.error` no servidor).
- Efeito: `INSERT ... ON DUPLICATE KEY UPDATE` idempotente em `perfis`,
  chaveado por `conta_id`.
- Sem registro em `auditoria` — a auditoria do projeto cobre mudança de
  papel/permissão, não edição de perfil (ver `lib/actions/permissoes.ts`
  para o que de fato é auditado).

### `obterEstatisticasSistema()` — `lib/actions/permissoes.ts`

- Acesso: só `papel = admin`.
- Retorna: `{ totalContas, totalContasComPendencia, totalAdmins }` — só
  contagens agregadas (`COUNT`), nunca email ou dado individual de outra
  conta. Usada pelo dashboard "Visão Geral" (T-06).

### `obterResumoConta()` — `lib/actions/dashboard.ts`

- Acesso: qualquer conta autenticada.
- Retorna: `{ email, papel, criadoEm }` da **própria** conta
  (`session.user.contaId`), nunca de outra conta. Usada pelo dashboard
  "Visão Geral" (T-06).

### `sairAction()` — `lib/actions/auth.ts`

- Acesso: qualquer conta autenticada (chamada só a partir do botão "Sair" do
  `Header`).
- Efeito: `signOut()` do NextAuth. Não aceita nenhum parâmetro do cliente.
  Extraída em módulo próprio (`"use server"` no topo do arquivo) porque
  `Header` é um Client Component — uma closure `"use server"` inline não é
  permitida ali (só dentro de Server Components).

## Autorização por objeto

Nenhum endpoint genérico enumera contas ou vínculos para quem não é admin.
Toda leitura de uma conta específica verifica que quem pergunta é a própria
conta ou um admin agindo dentro do escopo de `permissoes` (nunca de dados de
localização/vínculo, que não existem ainda nesta fase).

## Erros

Mensagens de erro nunca expõem stack trace, SQL ou detalhe interno — erro
genérico para o cliente, detalhe completo só em log de servidor (sem dado
sensível nesse log).

## Histórico

- 2026-12-25 — Criação do documento na Fase 2 (gatilho: primeira rota/Server
  Action reais do projeto).
- 2026-12-26 — Fase 3: novas Server Actions `obterPerfil`/`atualizarPerfil`
  (`lib/actions/perfil.ts`).
- 2026-12-26 — Navegação lateral e Visão Geral: novas Server Actions
  `obterEstatisticasSistema` (`lib/actions/permissoes.ts`), `obterResumoConta`
  (`lib/actions/dashboard.ts`) e `sairAction` (`lib/actions/auth.ts`);
  `atualizarPerfil` passa a validar `avatarSlug` contra o novo catálogo de 15
  opções (`AV01`-`AV15`).
