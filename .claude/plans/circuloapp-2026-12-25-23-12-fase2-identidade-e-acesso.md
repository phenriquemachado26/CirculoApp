# Plano: Fase 2 — Identidade e acesso (CírculoApp)

## Objetivo

Implementar login Google (NextAuth.js), criação idempotente de conta, RBAC de
três permissões (perfil, vínculos, mapa) + papel Administrador, painel de
permissões em `/configuracoes`, auditoria de mudanças de papel/permissão e
procedimento seguro (não automático) de provisionamento do administrador
inicial — conforme PBI02 e PBI03 do prompt mestre.

## Escopo desta tarefa (web)

Login Google via NextAuth.js, schema MySQL (contas/permissões/auditoria),
Server Actions/rotas protegidas, painel admin funcional, enforcement de
autorização no servidor nas quatro rotas já existentes (`/mapa`, `/pessoas`,
`/perfil`, `/configuracoes`), script de bootstrap do admin inicial, testes
com a camada de banco mockada (não há banco real disponível neste ambiente de
desenvolvimento).

## Fora do escopo desta tarefa (fica para depois, scope separado)

- **OAuth e sessão no app nativo (`mobile/`)**: depende da API web estar
  estável; tratar como tarefa seguinte depois que esta for aprovada, não
  nesta mesma entrega.
- Biometria/WebAuthn (PBI07, Fase 6).
- Deploy real na Hostinger — o usuário está subindo a Fase 1 manualmente;
  Fase 2 só entra em produção quando ele decidir atualizar o servidor.
- Credenciais reais: Google OAuth Client ID/Secret e conexão MySQL de
  produção continuam fora do repositório, só como nomes de variável em
  `.env.example`. O usuário preenche `.env.local` (não versionado) com os
  valores reais quando for testar localmente ou publicar.

## Decisões de arquitetura (ver `docs/Arquitetura.md`, novos ADRs)

- **Sessão**: JWT do NextAuth carrega só identidade mínima (id da conta,
  `sub` do Google, papel). Permissões (perfil/vínculos/mapa) **nunca** vão no
  token — são sempre consultadas no banco a cada operação protegida, para que
  uma revogação tenha efeito imediato (RN-PERM-002/003), já que um JWT
  assinado não pode ser invalidado por si só antes de expirar.
- **Admin inicial**: nunca automático. Script `scripts/provisionar-admin.mjs`
  (rodado manualmente pelo dono do projeto, com acesso ao banco) promove uma
  conta já existente (que já logou pelo menos uma vez) para `admin`. O login
  nunca promove ninguém sozinho — elimina o risco citado no prompt mestre
  ("nunca promover automaticamente o primeiro visitante").

## Arquivos envolvidos

- `db/migrations/001-contas-permissoes-auditoria.sql` (novo)
- `lib/db.ts` (novo — pool `mysql2/promise`)
- `lib/auth/` (novo — funções de criação idempotente de conta, checagem de
  permissão, auditoria)
- `auth.config.ts`, `auth.ts`, `app/api/auth/[...nextauth]/route.ts` (novo)
- `middleware.ts` (novo — protege `/mapa`, `/pessoas`, `/perfil`,
  `/configuracoes` checando sessão; a checagem de permissão fina continua no
  servidor de cada página/Server Action, não só no middleware)
- `app/configuracoes/page.tsx` (reescrito — painel admin real)
- `app/mapa|pessoas|perfil/page.tsx` (ajustados — mostram aviso de "aguardando
  liberação" quando a permissão específica está desligada, em vez do shell
  genérico da Fase 1)
- `lib/actions/permissoes.ts` (novo — Server Action que só admin pode chamar)
- `scripts/provisionar-admin.mjs` (novo)
- `.env.example` (atualizado — novas variáveis)
- `docs/Auth.md`, `docs/API.md` (novos — gatilho disparado nesta fase)
- `docs/Arquitetura.md`, `docs/RegrasNegocio.md`, `docs/Infraestrutura.md`,
  `docs/Organograma.md`, `docs/Progresso.md`, `docs/Memoria.md` (atualizados)
- `tests/unit/` (novos testes com `mysql2/promise` mockado)

## Etapas

1. Governança: criar/atualizar os documentos acima (eu, inline, Planner).
2. Delegar ao Coder (Haiku): schema SQL, `lib/db.ts`, NextAuth config,
   middleware, painel admin, Server Actions, script de bootstrap, testes.
3. Validator (Sonnet): aderência às regras RN-AUTH/RN-PERM, checar que
   nenhuma permissão é decidida só no cliente, checar idempotência de conta,
   checar que o bootstrap de admin não é automático.
4. Tester (Haiku): lint/typecheck/test/build — e eu reproduzo os resultados
   manualmente antes de aceitar qualquer veredito (lição da Fase 1).
5. Security Specialist (Sonnet): IDOR no painel admin, CSRF (NextAuth
   cuida nativamente, mas confirmar), exposição de `AUTH_SECRET`/segredos,
   enumeração de e-mail, SQL parametrizado (sem concatenação).
6. Corrigir o que for `REJECTED`, repetir revisões afetadas.
7. Commit + push para `https://github.com/phenriquemachado26/CirculoApp.git`
   (regra permanente do usuário — sem precisar perguntar de novo).

## Sincronização de documentação

| Documento                | Previsto    | Motivo                                                              |
| ------------------------ | ----------- | -------------------------------------------------------------------- |
| `docs/RegrasNegocio.md`  | atualizado  | Entidades E-CONTA/E-PERMISSAO/E-AUDITORIA saem de "a definir"         |
| `docs/Arquitetura.md`    | atualizado  | ADR-007 (sessão JWT + checagem server-side), ADR-008 (bootstrap admin) |
| `docs/Organograma.md`    | atualizado  | Novo fluxo de login e painel admin                                    |
| `docs/Infraestrutura.md` | atualizado  | Novas variáveis de ambiente, script de bootstrap                      |
| `docs/API.md`            | criado      | Gatilho: primeira rota de API real (`/api/auth/[...nextauth]`)        |
| `docs/Frontend.md`       | atualizado  | Painel admin e avisos de "aguardando liberação" são componentes novos |
| `docs/Auth.md`           | criado      | Gatilho: authn/authz real nasce nesta fase                            |
| `docs/RAG.md`            | sem alteração | Nenhuma mudança na ordem de recuperação                             |
| `docs/Progresso.md`      | atualizado  | Sempre                                                                |
| `docs/Memoria.md`        | atualizado  | Decisões de sessão/bootstrap e qualquer armadilha encontrada          |
| `docs/Harness.md`        | sem alteração | Fluxo multiagente não mudou                                         |

## Validação

- [ ] Validator aprovou.
- [ ] Tester aprovou (e eu reproduzi os resultados manualmente).
- [ ] Security Specialist aprovou.
- [ ] Tabela de sincronização conferida contra o diff real.
- [ ] `docs/Progresso.md` atualizado.

## Riscos e decisões pendentes

- Sem banco real disponível neste ambiente — testes usam `mysql2/promise`
  mockado; a primeira verificação contra um MySQL real só acontece quando o
  usuário configurar `.env.local`/produção.
- Credenciais do Google Cloud Console (Client ID/Secret) e da Hostinger
  (MySQL) continuam responsabilidade do usuário — nada disso é inventado ou
  commitado.
- OAuth/sessão no app nativo fica fora desta entrega (ver "Fora do escopo").
