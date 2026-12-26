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

## Fluxo de navegação (Fase 1)

```text
Visitante → Home (T-01) → clica em item de menu demonstrativo
                              ├── Mapa (T-02, shell)
                              ├── Pessoas vinculadas (T-03, shell)
                              ├── Meu perfil (T-04, shell)
                              └── Configurações (T-05, shell, só se admin)
Visitante → rota inexistente → 404 (T-01) → volta para Home
```

Nenhuma dessas rotas tem dado real, chamada protegida ou ação funcional nesta
fase (RN-PERM-004).

## Histórico

- 2026-12-25 — Criação do documento na Fase 1.
