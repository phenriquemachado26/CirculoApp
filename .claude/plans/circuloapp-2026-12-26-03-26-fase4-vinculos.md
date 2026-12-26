# Plano: Fase 4 — Vínculos (convites, consentimento direcional, bloqueio) + UI

## Objetivo

Implementar a funcionalidade real de "Pessoas Vinculadas": convite por email,
aceite/recusa, reciprocidade automática pós-aceite (com opção de recusar e
solicitar novamente), bloqueio/desbloqueio, indicador in-app de convites
pendentes. Além disso, reduzir espaços laterais e reorganizar campos nas
telas existentes (Perfil, Configurações, Visão Geral, Mapa).

## Contexto (fluxo confirmado pelo usuário via AskUserQuestion)

1. A insere o email de B em "Pessoas". Convite fica pendente, associado ao
   email (nunca revela se B já tem conta — RN-VINCULO-004).
2. Quando a conta com esse email loga (mesmo que seja depois do convite),
   o convite passa a aparecer para B em "Pessoas".
3. B aceita → vínculo criado: B compartilha com A (A passa a ver a
   localização de B, quando o Mapa existir na Fase 5). B recusa → convite
   fica recusado; A pode solicitar de novo.
4. Ao aceitar, o sistema gera automaticamente uma segunda solicitação,
   agora para A: "autoriza B a ver sua localização também?". Se A aceitar,
   o vínculo fica mútuo. Se A recusar, B pode clicar em "solicitar
   novamente" para reabrir essa pergunta para A.
5. Bloqueio: impede novos convites entre as duas contas e desativa
   qualquer vínculo existente nos dois sentidos, imediatamente.
6. Notificação: só in-app (contador de convites pendentes na Sidebar/Visão
   Geral) — sem email/push nesta fase.

## Arquivos envolvidos

- `db/migrations/003-vinculos.sql` (novo) — tabelas `convites`, `vinculos`,
  `bloqueios`.
- `lib/auth/contas.ts` — resolver `destinatario_conta_id` de convites
  pendentes no login (match por email).
- `lib/actions/vinculos.ts` (novo) — todas as Server Actions do domínio.
- `app/pessoas/page.tsx` — tela real (convites recebidos/enviados, vínculos
  nos dois sentidos, bloqueados).
- `components/pessoas/ConviteForm.tsx` (novo, client) — form de envio de
  convite por email.
- `components/Sidebar.tsx` — badge de convites pendentes no item "Pessoas".
- `app/visao-geral/page.tsx` — indicador de convites pendentes.
- `app/perfil/page.tsx`, `components/PerfilForm.tsx`,
  `app/configuracoes/page.tsx`, `app/mapa/page.tsx` — reorganização de
  campos e redução de padding lateral.
- `docs/RegrasNegocio.md` — RN-VINCULO-005/006/007 novas; E-CONVITE,
  E-VINCULO, E-BLOQUEIO confirmadas com schema real; T-03 atualizada.
- `tests/unit/vinculos.test.ts` (novo).

## Etapas

1. Migração SQL (convites/vinculos/bloqueios, com FKs e índices).
2. `lib/auth/contas.ts`: resolver convites pendentes pelo email no login.
3. `lib/actions/vinculos.ts`: enviarConvite, listarConvitesRecebidos/
   Enviados, responderConvite (com reciprocidade automática),
   solicitarNovamente, listarVinculos, revogarVinculo, bloquearConta,
   desbloquear, listarBloqueados, contarConvitesPendentes — todas
   revalidando permissão "vinculos" no servidor (RN-PERM-002) e nunca
   confiando em contaId vindo do cliente.
3. UI de `app/pessoas/page.tsx`: seções "Convites recebidos", "Convites
   enviados", "Quem me vê", "Quem eu vejo", "Bloqueados" — ações via forms
   com Server Action inline (mesmo padrão de `PermissaoToggle`).
4. Badge de pendências na Sidebar + indicador na Visão Geral.
5. Padding lateral reduzido (`max-w-5xl`/`max-w-6xl` conforme página) e
   campos de Perfil/Configurações reorganizados em grid.
6. Testes unitários (fluxo completo: convite → aceite → reciprocidade →
   bloqueio → revogação; anti-enumeração de email; contaId sempre da
   sessão).
7. Rodar lint/typecheck/test/build diretamente.
8. Sincronizar documentação (tabela abaixo) e `docs/Progresso.md`.
9. Validator + Security Specialist (subagentes Sonnet independentes) —
   atenção especial a IDOR entre convites/vínculos/bloqueios e a
   enumeração de email.
10. Commit + push para `main` (= deploy real, ADR-010) após aprovações.

## Sincronização de documentação

| Documento                | Previsto    | Motivo                                              |
| ------------------------ | ----------- | ---------------------------------------------------- |
| `docs/RegrasNegocio.md`  | atualizado  | RN-VINCULO-005/006/007; E-CONVITE/E-VINCULO/E-BLOQUEIO; T-03 |
| `docs/Arquitetura.md`    | atualizado  | ADR da reciprocidade automática e anti-enumeração     |
| `docs/Organograma.md`    | atualizado  | Fluxo de convite/vínculo/bloqueio                     |
| `docs/Infraestrutura.md` | sem alteração | Nenhuma mudança de deploy/env                       |
| `docs/API.md`            | atualizado  | Novas Server Actions de `lib/actions/vinculos.ts`     |
| `docs/Frontend.md`       | atualizado  | Nova tela Pessoas, `ConviteForm`, badge na Sidebar     |
| `docs/Auth.md`           | sem alteração | Nenhuma mudança de authn/sessão                     |
| `docs/RAG.md`            | sem alteração | —                                                     |
| `docs/Progresso.md`      | atualizado  | sempre                                                |
| `docs/Memoria.md`        | atualizado  | Decisões do fluxo de reciprocidade/bloqueio           |
| `docs/Harness.md`        | sem alteração | —                                                   |

## Validação

- [ ] Validator aprovou.
- [ ] Tester aprovou (lint/typecheck/test/build).
- [ ] Security Specialist aprovou (foco em IDOR e enumeração de email).
- [ ] Tabela de sincronização conferida contra o diff real.
- [ ] `docs/Progresso.md` atualizado.

## Riscos e decisões pendentes

- Apelido/avatar por vínculo (RN-VINCULO-003, E-PERSONALIZACAO) **fora do
  escopo desta entrega** — não foi pedido explicitamente; listar a pessoa
  vinculada pelo nome de exibição/apelido do próprio perfil dela (já
  público) e pelo email, sem personalização por quem vincula.
- Convites não expiram nesta fase (sem TTL) — pode ser adicionado depois
  se necessário.
- Desbloqueio foi incluído por simetria/segurança (evitar bloqueio
  permanente sem saída), não foi pedido explicitamente — fácil de remover
  se o usuário preferir que bloqueio seja definitivo.
