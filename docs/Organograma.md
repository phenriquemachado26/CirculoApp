# Organograma — CírculoApp

Mapa textual dos módulos nesta fase (diagrama visual via skill `archify` ainda
pendente — ver `docs/Progresso.md`).

```text
CirculoApp/
├── app/                      # Next.js App Router
│   ├── layout.tsx            # layout raiz, identidade visual
│   ├── page.tsx              # Home pública (T-01)
│   ├── not-found.tsx         # Erro 404 amigável (T-01)
│   ├── mapa/                 # shell demonstrativo (T-02)
│   ├── pessoas/               # shell demonstrativo (T-03)
│   ├── perfil/                # shell demonstrativo (T-04)
│   └── configuracoes/         # shell demonstrativo, só admin (T-05)
├── components/                # componentes de UI compartilhados
├── mobile/                    # scaffold Expo (vazio nesta fase — ADR-002)
├── docs/                      # governança documental (este diretório)
└── .claude/plans/             # planos de execução por tarefa
```

## Fluxo de navegação (Fase 1 — ainda vale para visitante não autenticado)

```text
Visitante → Home (T-01) → clica em item de menu demonstrativo
                              ├── Mapa (T-02, shell)
                              ├── Pessoas vinculadas (T-03, shell)
                              ├── Meu perfil (T-04, shell)
                              └── Configurações (T-05, shell, só se admin)
Visitante → rota inexistente → 404 (T-01) → volta para Home
```

## Fluxo de login e permissões (Fase 2)

```text
Visitante → Home → "Entrar com Google" → NextAuth (Google OAuth)
   ├── email não verificado → rejeita, nenhuma conta criada (RN-AUTH-004)
   └── email verificado
         ├── conta não existe → cria (papel=usuario, 3 permissões=false)
         └── conta existe → autentica, papel/permissões preservados

Usuário autenticado → /mapa | /pessoas | /perfil
   ├── permissão correspondente habilitada → acesso (ainda shell, dado real
   │   entra nas Fases 3-5)
   └── permissão desligada → aviso "aguardando liberação" (RN-PERM-005)

Usuário autenticado (papel=admin) → /configuracoes
   → lista de contas pendentes → liga/desliga permissão de uma conta
   → grava auditoria, efeito imediato na próxima checagem (ADR-007)

Admin inicial: NUNCA criado pelo login. Só por
`scripts/provisionar-admin.mjs`, rodado manualmente (ADR-008).
```

Nenhuma rota lê localização, vínculo ou dado de terceiros nesta fase — isso
começa nas Fases 4/5.

## Histórico

- 2026-12-25 — Criação do documento na Fase 1.
- 2026-12-25 — Fase 2: fluxo de login e permissões.
