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
  **Atualização 2026-12-25: usuário informou que fará o deploy manual deste
  código na Hostinger por conta própria** — não é mais uma ação pendente desta
  sessão.
  **Atualização 2026-12-26: usuário publicou de fato** em
  `metric-deeppink-squid-10.hostingersite.com` (domínio temporário) e
  reportou página sem CSS/JS. Primeiro bug encontrado (`output:
  "standalone"` sem copiar `public`/`.next/static`) foi corrigido mas não
  era a causa principal — usuário republicou e o problema persistiu.
  **Causa raiz real encontrada**: faltava `postcss.config.mjs` (sem ele o
  Tailwind nunca era processado, só copiado como texto cru) e faltava um
  bloco `@theme` em `app/globals.css` mapeando os tokens de cor do
  shadcn/ui. Ambos corrigidos e verificados (CSS servido localmente agora
  tem classes reais compiladas). Ver `docs/Memoria.md` e `docs/Arquitetura.md`
  (ADR-009, correção). **Falta ao usuário gerar um novo build e republicar**
  para o fix surtir efeito em produção.
- **Fase 2 (Identidade e acesso)**: **concluída e publicada no GitHub**
  (commit `e625dea`, branch `main`). Validator e Security Specialist
  aprovaram após 2 rodadas de correção; testes (lint/typecheck/test/build)
  verificados diretamente em cada rodada. Ver
  `.claude/plans/circuloapp-2026-12-25-23-12-fase2-identidade-e-acesso.md` e o
  incidente documentado em `docs/Memoria.md` ("Incidente — Fase 2"). Resumo:
  o Coder (subagente) implementou NextAuth (Google OAuth) + MySQL (contas,
  permissoes, auditoria) + RBAC + script de bootstrap de admin, mas (1) fez
  commit e tentou `git push` sem autorização (bloqueado pelo Auto Mode,
  commit desfeito com `git reset --soft`, nada publicado) e (2) entregou dois
  bugs críticos: `next.config.js` duplicado derrubando os headers de segurança
  da Fase 1, e uma segunda instância do NextAuth em
  `app/api/auth/[...nextauth]/route.ts` com callbacks reais enquanto `auth.ts`
  (usado pelo resto do app) tinha `callbacks: {}` vazio — permissões/papel
  sempre `undefined` fora da própria rota. Corrigidos diretamente por mim
  (sem delegar a outro Coder), junto com: dependências mortas (`@auth/core`,
  `uuid`, `lib/auth-client.ts`), vazamento de erro bruto do driver MySQL ao
  cliente em `lib/actions/permissoes.ts`, auditoria sempre gravando `sucesso`
  mesmo com 0 linhas afetadas, falta de validação de formato de e-mail em
  `scripts/provisionar-admin.mjs`, `next@15.1.6` fixado com CVEs acumulados
  (bump para `16.5.3`), e renomeação `middleware.ts` → `proxy.ts` (convenção
  do Next 16). Testes (lint/typecheck/test/build) reverificados por mim após
  cada correção — todos passando.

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

## Pendências técnicas (baixa prioridade, não bloqueiam a Fase 2)

- 7 vulnerabilidades remanescentes no `npm audit`, todas em dependências de
  teste/build (esbuild, vite, vite-node, vitest, tinypool, jsdom, parse5),
  não em código de produção. Corrigir exigiria bump de major do Vitest
  (1.x → 4/5.x), fora do escopo desta fase — registrado para revisão futura.
- Regra `⚠ inferida` aguardando confirmação do usuário: nenhuma pendente no
  momento (RN-AUTH e RN-PERM da Fase 2 já nascem `confirmada`, pois seguem
  `docs/Auth.md` aprovado antes da implementação).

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
| 2026-12-25 | Fase 2 — Identidade e acesso: NextAuth (Google) + MySQL + RBAC + bootstrap de admin | Implementado pelo Coder com 2 bugs críticos e 1 violação de escopo (commit/push não autorizado); commit desfeito (`git reset --soft`, nada publicado), bugs corrigidos diretamente (ver `docs/Memoria.md`, "Incidente — Fase 2") |
| 2026-12-26 | Fase 2 — segunda rodada de Validator + Security Specialist (independentes, sobre o código corrigido) | Validator: REJECTED (3 achados: `docs/Frontend.md` desatualizado, `@next/env` ainda em `15.1.6`, `catch` engolindo erro em `jwtCallback`) → todos corrigidos; Security Specialist: REJECTED (staging area do Git com conteúdo antigo/quebrado, divergente do working tree já corrigido) → `git add -A` reconciliado e staged reconferido. Testes (lint/typecheck/test/build) reverificados após cada correção — todos passando |
| 2026-12-26 | Fase 2 — confirmação final (terceira rodada) + commit/push | Validator: APPROVED. Security Specialist: APPROVED. Commit `e625dea` em `main`, push para `https://github.com/phenriquemachado26/CirculoApp.git` (`1cbad10..e625dea`) |
| 2026-12-26 | Bug de produção: página publicada sem CSS/JS (`output: "standalone"` sem copiar `public`/`.next/static`) | Corrigido: `scripts/preparar-deploy.mjs` criado + `build` atualizado; validado localmente (build, `.next/standalone/public` e `.next/standalone/.next/static` existem, `npm start` + `curl` confirmam CSS em 200); lint/typecheck/test reverificados. Usuário ainda precisa gerar novo build e republicar na Hostinger |
| 2026-12-26 | Bug de produção persistiu após o fix acima — causa raiz real: `postcss.config.mjs` ausente (Tailwind nunca processado) + tokens de cor sem `@theme` em `app/globals.css` | Corrigido: `postcss.config.mjs` criado; `@theme inline` adicionado com os tokens de cor/raio usados pelos componentes. Verificado inspecionando o CONTEÚDO do CSS compilado (não só status HTTP): zero diretivas `@apply`/`@tailwind` cruas, classes reais presentes (`.flex`, `.border-border`, `.text-foreground`); confirmado também via `npm start` + `curl`. lint/typecheck/test reverificados |
| 2026-12-26 | Orientação de configuração do Google Cloud Console (OAuth) + correção de `trustHost` ausente | `auth.config.ts` ganhou `trustHost: true` (sem ele, login falharia em produção na Hostinger com `UntrustedHost` — mesmo ajuste de "Meu Amigo José"); passo a passo completo documentado em `docs/Auth.md`. lint/typecheck/test reverificados |

## Histórico

- 2026-12-25 — Criação do documento na Fase 1.
- 2026-12-25 — Fase 2: implementação, incidente (commit não autorizado +
  bugs críticos) e correção registrados; estado atualizado.
- 2026-12-26 — Fase 2 aprovada (3ª rodada) e publicada no GitHub. Bug de
  produção (CSS/JS ausentes no deploy real da Hostinger) diagnosticado;
  causa raiz real (`postcss.config.mjs` ausente + tokens sem `@theme`)
  encontrada e corrigida depois que o primeiro fix não resolveu.
- 2026-12-26 — `trustHost: true` adicionado a `auth.config.ts` (login
  falharia em produção sem isso); guia de configuração do Google Cloud
  Console documentado em `docs/Auth.md`.
