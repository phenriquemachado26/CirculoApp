# Progresso — CírculoApp

Estado exato do projeto e backlog. Atualizado em **toda** tarefa concluída —
é o documento que permite a qualquer ferramenta (incluindo Codex, fora desta
sessão) retomar o trabalho sem reconstruir contexto perdido.

## Estado atual

- **Fase 0 (Descoberta)**: concluída em modo conversa — stack e modelo de
  deploy confirmados pelo usuário (mesmo padrão de "Meu Amigo José"), arquitetura
  nativa (React Native + Expo, background location real) confirmada e
  antecipada para as Fases 2/4/5. Protótipo HTML recebido e analisado. Domínio/
  subdomínio e plano Hostinger exato **ainda não confirmados**.
- **Fase 1 (Fundação publicável)**: **concluída e publicada no GitHub**
  (commit `5aec83a`, branch `main`, ver
  `.claude/plans/circuloapp-2026-12-25-22-50-fase1-fundacao-publicavel.md`).
  Validator aprovou, Security Specialist aprovou após correção de
  `.gitignore`, testes (lint/typecheck/test/build) confirmados passando.
  **Deploy real na Hostinger ainda não foi feito** — só o código está no
  GitHub; falta domínio/subdomínio e autorização específica de publicação.

## Backlog (próximos passos, nesta ordem)

1. Fase 1 — Fundação publicável: scaffold Next.js/Tailwind/shadcn/ui, home
   responsiva, navegação demonstrativa (shells, sem dados reais), 404, CI,
   `server.js`, scaffold `mobile/` Expo vazio. **Sem deploy real.**
2. Fase 2 — Identidade e acesso: NextAuth.js (Google), conta idempotente,
   painel de permissões, auditoria; + OAuth mobile e biometria local no app
   nativo.
3. Fase 3 — Perfil e personalização: campos opcionais, 10 avatares,
   acessibilidade.
4. Fase 4 — Vínculos: convites, consentimento direcional, notificações,
   bloqueio, revogação, testes A/B/C; + telas nativas de convite/pessoas.
5. Fase 5 — Mapa: schema de localização, API com autorização por objeto,
   atualização em tempo real; + permissões de localização em segundo plano no
   app nativo, fila de envio offline, testes em dispositivo físico.
6. Fase 6 — PWA/passkeys web + submissão às lojas (TestFlight, Play Store).
7. Fase 7 — Preparação operacional: segurança, privacidade, retenção, backups,
   observabilidade, carga, piloto consentido.

## Pendências que bloqueiam publicação (não bloqueiam desenvolvimento)

- Confirmar domínio/subdomínio pretendido na Hostinger (bloqueia só o deploy
  real, não o push para o GitHub).
- Confirmar o plano Hostinger exato (nome do plano, recursos).
- Criar conta Apple Developer Program e Google Play Developer antes da
  submissão às lojas (Fase 6) — ver `docs/Arquitetura.md`, ADR-004.

## Repositório remoto

- Destino confirmado pelo usuário (2026-12-25):
  `https://github.com/phenriquemachado26/CirculoApp.git`.
- Regra permanente (usuário, 2026-12-25): o Git deve sempre estar atualizado —
  commit + push ao final de cada tarefa/fase aprovada, sem precisar de nova
  autorização a cada vez (ver `CLAUDE.md`, seção "Publicação").

## Log de tarefas

| Data | Tarefa | Resultado |
| --- | --- | --- |
| 2026-12-25 | Análise da documentação + estimativa de tokens do roadmap completo | Concluído (conversa, sem alteração de arquivo) |
| 2026-12-25 | Confirmação de arquitetura nativa (React Native + Expo, background location real) | Concluído (decisão registrada em ADR-004) |
| 2026-12-25 | Fase 1 — bootstrap de governança (`CLAUDE.md` local + `docs/`) | Concluído (este commit) |
| 2026-12-25 | Fase 1 — scaffold do código (Next.js, páginas demonstrativas, CI, `server.js`, `mobile/`, `docs/Frontend.md`) | Implementado e aprovado (Validator: APPROVED; Security Specialist: REJECTED→corrigido `.gitignore`→APPROVED; testes confirmados passando via execução direta: lint, typecheck, test 5/5, build 6 rotas) |
| 2026-12-25 | Fase 1 — commit e push inicial | Concluído — commit `5aec83a` em `main`, push para `https://github.com/phenriquemachado26/CirculoApp.git` |

## Histórico

- 2026-12-25 — Criação do documento na Fase 1.
