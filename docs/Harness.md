# Harness — CírculoApp

Fluxo multiagente obrigatório para toda tarefa não trivial (herdado de
`~/.claude/CLAUDE.md`).

## Papéis e modelos

| Papel | Modelo | Responsabilidade |
| --- | --- | --- |
| Planner | Sonnet | Lê governança e especificação, cria plano em `.claude/plans/`. |
| Coder | Haiku | Implementa o plano em passos pequenos; nunca aprova o próprio trabalho. |
| Validator | Sonnet | Revisa aderência ao plano, regras de negócio e tabela de sincronização. |
| Tester | Haiku | Executa lint/typecheck/test/build; registra resultado. |
| Security Specialist | Sonnet | Audita segurança mesmo em tarefas aparentemente não relacionadas. |

## Fluxo de aprovação

1. Planner entrega plano.
2. Coder implementa.
3. Validator, Tester e Security Specialist revisam em paralelo, após o Coder
   entregar uma implementação testável.
4. Qualquer `REJECTED` volta para o Coder corrigir; revisões afetadas se
   repetem até aprovação.
5. Tarefa só conclui com as três aprovações e a tabela de sincronização de
   documentação preenchida com o estado real.

## Ferramentas do harness usadas neste projeto

- `.claude/plans/` para planos por tarefa.
- `docs/` para governança viva (11 documentos, 2 ainda não aplicáveis nesta
  fase: API e Auth).
- Git local (sem remote configurado nesta fase — ver `docs/Infraestrutura.md`).

## Histórico

- 2026-12-25 — Criação do documento na Fase 1.
