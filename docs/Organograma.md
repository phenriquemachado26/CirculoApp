# Organograma — CírculoApp

Mapa textual dos módulos nesta fase (diagrama visual via skill `archify` ainda
pendente — ver `docs/Progresso.md`).

```text
CirculoApp/
├── app/                      # Next.js App Router
│   ├── layout.tsx            # layout raiz — com sessão: <Header/>+<Sidebar/>; sem: children puro
│   ├── page.tsx              # Tela de login, duas colunas (T-01)
│   ├── not-found.tsx         # Erro 404 amigável (T-01)
│   ├── visao-geral/          # RequerLogin → dashboard com indicadores reais (T-06)
│   ├── mapa/                 # RequerLogin → aviso → shell (T-02)
│   ├── pessoas/               # RequerLogin → aviso → shell (T-03)
│   ├── perfil/                # RequerLogin → aviso → PerfilForm real (T-04)
│   └── configuracoes/         # RequerLogin → restrito (não-admin) → painel (T-05)
├── components/                # RequerLogin, PerfilForm, Header (identidade+logout), Sidebar (menu lateral), etc.
├── lib/perfil/avatares.ts     # catálogo fixo de 15 avatares familiares (AV01-AV15)
├── lib/actions/auth.ts        # Server Action de logout (sairAction), para o Header client
├── lib/actions/dashboard.ts   # obterResumoConta — dados reais para a Visão Geral
├── mobile/                    # scaffold Expo (vazio nesta fase — ADR-002)
├── docs/                      # governança documental (este diretório)
└── .claude/plans/             # planos de execução por tarefa
```

## Fluxo de navegação (visitante sem sessão, a partir da Fase 3)

```text
Visitante → Home (T-01, tela de login) → "Entrar com Google"
Visitante → acessa /visao-geral, /mapa, /pessoas, /perfil ou /configuracoes
          diretamente pela URL → RequerLogin (RN-AUTH-008), sem nenhum
          cabeçalho/menu lateral em volta (ADR-012: shell só aparece com sessão)
Visitante → rota inexistente → 404 (T-01) → volta para Home
Conta autenticada → acessa / → redirect("/visao-geral") (T-01 ajustada,
          2026-12-26) — não mostra mais a tela de marca/login para quem já
          está logado
```

## Fluxo de navegação (usuário autenticado, a partir de ADR-012)

```text
Login bem-sucedido → layout.tsx detecta sessão → renderiza Header + Sidebar
Header: logo "CírculoApp" → sempre leva a /visao-geral
        avatar + nome + email + papel (dados reais da conta/perfil)
        botão "Sair" → sairAction (lib/actions/auth.ts) → signOut()
Sidebar (menu lateral, clique troca o conteúdo da área principal):
   ├── Visão Geral (T-06) — dashboard com indicadores reais
   ├── Mapa (T-02)
   ├── Pessoas (T-03)
   ├── Perfil (T-04)
   └── Configurações (T-05)
Mobile: Sidebar vira painel deslizante, aberto pelo botão de menu no Header
```

## Fluxo de login e permissões (Fase 2)

```text
Visitante → Home → "Entrar com Google" → NextAuth (Google OAuth)
   ├── email não verificado → rejeita, nenhuma conta criada (RN-AUTH-004)
   └── email verificado
         ├── conta não existe → cria (papel=usuario, 3 permissões=false)
         └── conta existe → autentica, papel/permissões preservados

Usuário autenticado → /mapa | /pessoas | /perfil
   ├── permissão correspondente habilitada (ou papel=admin, RN-PERM-006,
   │   só a própria conta) → acesso — Mapa/Pessoas ainda shell (dado real
   │   entra nas Fases 4/5); Perfil já é funcional (PerfilForm, Fase 3)
   └── permissão desligada → aviso "aguardando liberação" (RN-PERM-005)

Usuário autenticado (papel=admin) → /configuracoes
   → lista de contas pendentes → liga/desliga permissão de uma conta
   → grava auditoria, efeito imediato na próxima checagem (ADR-007)

Admin inicial: NUNCA criado pelo login. Só por
`scripts/provisionar-admin.mjs`, rodado manualmente (ADR-008).
```

Nenhuma rota lê localização ou vínculo de terceiros nesta fase — isso começa
nas Fases 4/5. Perfil (dados da própria conta) já é real desde a Fase 3.

## Histórico

- 2026-12-25 — Criação do documento na Fase 1.
- 2026-12-25 — Fase 2: fluxo de login e permissões.
- 2026-12-26 — Fase 3: login exigido antes de conteúdo (`RequerLogin`) nas
  quatro telas protegidas; Meu Perfil passa a ser funcional; tela inicial
  redesenhada como tela de login em duas colunas.
- 2026-12-26 — ADR-012: navegação pós-login migrada para menu lateral
  (Sidebar) + header de identidade; nova rota `/visao-geral` (T-06, dashboard).
- 2026-12-26 — Correção pós-deploy: `/` passa a redirecionar conta
  autenticada para `/visao-geral`, em vez de mostrar a tela de marca/login
  de novo dentro do shell.
