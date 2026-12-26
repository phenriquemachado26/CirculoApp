# Plano: Navegação lateral, header de identidade, avatares familiares e Visão Geral

## Objetivo

Reestruturar a navegação pós-login (menu lateral + header com identidade),
trocar o catálogo de avatares para temática de pessoas/família, garantir que
perfil parta dos dados reais da conta, persistir as permissões do admin como
habilitadas, permitir logout de qualquer tela, criar o dashboard "Visão Geral"
e padronizar/responsivizar a UI.

## Contexto

Pedido do usuário (mensagem única, multi-domínio): menu lateral para
navegação, catálogo de 15 avatares voltados a papéis familiares, perfil usando
nome da conta logada como padrão, header exibindo avatar+nome+email+papel,
permissões do admin persistidas como habilitadas (não só bypass em runtime),
logout acessível de qualquer tela, padronização visual, menos espaço lateral,
responsividade, e uma nova funcionalidade "Visão Geral" (dashboard com
indicadores reais do sistema) para a qual o ícone do header sempre aponta.

## Arquivos envolvidos

- `lib/perfil/avatares.ts` (reescrita do catálogo)
- `docs/RegrasNegocio.md` (RN-PERFIL-004 revisada; nova RN-PERM-007)
- `lib/auth/contas.ts` (auto-habilitar permissões do admin em `obterOuCriarConta`)
- `scripts/provisionar-admin.mjs` (espelhar o auto-habilitar na promoção)
- `app/perfil/page.tsx` (default do nome a partir de `session.user.name`)
- `lib/actions/auth.ts` (novo — Server Action de logout para componente client)
- `components/Header.tsx` (reescrita — identidade + logout + logo→/visao-geral)
- `components/Sidebar.tsx` (novo — menu lateral responsivo)
- `app/layout.tsx` (app-shell: Header + Sidebar + perfil)
- `app/visao-geral/page.tsx` (novo — dashboard)
- `lib/actions/permissoes.ts` (nova `obterEstatisticasSistema`, admin-only)
- `app/configuracoes/page.tsx`, `app/mapa/page.tsx`, `app/pessoas/page.tsx`,
  `app/page.tsx` (padronização de cores/botões, redução de padding lateral)
- `tests/unit/*.test.ts` (novos casos: self-heal admin, estatísticas)

## Etapas

1. Reescrever catálogo de avatares (15 entradas, pessoas/família).
2. Self-heal de permissões do admin (DB-level, idempotente) + mesma lógica no
   script de provisionamento.
3. Perfil: default do nome de exibição a partir da conta Google quando vazio.
4. Server Action de logout (`lib/actions/auth.ts`) + novo Header (client) com
   avatar/nome/email/papel + logout + logo apontando para `/visao-geral`.
5. Sidebar (menu lateral, responsivo, próprio estado mobile).
6. `app/layout.tsx`: buscar perfil junto da sessão, montar app-shell.
7. Página `/visao-geral`: indicadores reais (conta, permissões, perfil
   preenchido) + indicadores agregados só para admin.
8. Padronização visual (tokens de cor, botões) e redução de padding lateral
   nas páginas existentes.
9. Testes novos (self-heal, estatísticas) + rodar suíte completa.
10. Sincronizar documentação (tabela abaixo) e `docs/Progresso.md`.
11. Validator + Security Specialist (subagentes Sonnet independentes).
12. Commit + push para `main` (= deploy real, ADR-010) após aprovações.

## Sincronização de documentação

| Documento                | Previsto    | Motivo                                              |
| ------------------------ | ----------- | ---------------------------------------------------- |
| `docs/RegrasNegocio.md`  | atualizado  | RN-PERFIL-004 revisada; nova RN-PERM-007              |
| `docs/Arquitetura.md`    | atualizado  | Novo padrão de app-shell (sidebar+header)             |
| `docs/Organograma.md`    | atualizado  | Nova tela Visão Geral; navegação lateral              |
| `docs/Infraestrutura.md` | sem alteração | Nenhuma mudança de deploy/env                       |
| `docs/API.md`            | atualizado  | Nova função `obterEstatisticasSistema`                |
| `docs/Frontend.md`       | atualizado  | Sidebar, Header novo, avatares, Visão Geral           |
| `docs/Auth.md`           | atualizado  | Self-heal de permissões do admin; logout via Header   |
| `docs/RAG.md`            | sem alteração | Nenhuma mudança de corpus/capacidade                |
| `docs/Progresso.md`      | atualizado  | sempre                                                |
| `docs/Memoria.md`        | atualizado  | Decisões não óbvias (self-heal, server action logout) |
| `docs/Harness.md`        | sem alteração | Nenhuma mudança de papel/fluxo do harness            |

## Validação

- [ ] Validator aprovou.
- [ ] Tester aprovou (lint/typecheck/test/build).
- [ ] Security Specialist aprovou.
- [ ] Tabela de sincronização preenchida com o estado real e conferida contra o diff.
- [ ] `docs/Progresso.md` atualizado.

## Riscos e decisões pendentes

- Typo do usuário "Avó, Avó" interpretado como "Avô, Avó" (par de gênero,
  consistente com as demais entradas) — seguir com essa correção.
- `/` (home) mantida como está (card de status + sair) — Visão Geral é uma
  rota nova e independente; não decidido pelo usuário redirecionar `/` para
  lá, então não alterado nesta tarefa.
