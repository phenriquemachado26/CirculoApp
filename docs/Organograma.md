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
│   ├── mapa/                 # RequerLogin → aviso → tela real de localização (T-02, Fase 5)
│   ├── pessoas/               # RequerLogin → aviso → tela real de vínculos (T-03, Fase 4)
│   ├── perfil/                # RequerLogin → aviso → PerfilForm real (T-04)
│   └── configuracoes/         # RequerLogin → restrito (não-admin) → painel (T-05)
├── components/                # RequerLogin, PerfilForm, Header (identidade+logout), Sidebar (menu lateral), etc.
│   ├── pessoas/ConviteForm.tsx # formulário de convite por email (Client Component, Fase 4)
│   ├── configuracoes/ListaContasPermissoes.tsx # busca + accordion de contas (Client Component, RN-PERM-010)
│   └── mapa/                 # CompartilharLocalizacao (toggle), MapaVinculosClient → MapaVinculos (Leaflet, Fase 5)
├── lib/perfil/avatares.ts     # catálogo fixo de 15 avatares familiares (AV01-AV15)
├── lib/actions/auth.ts        # Server Action de logout (sairAction), para o Header client
├── lib/actions/dashboard.ts   # obterResumoConta — dados reais para a Visão Geral
├── lib/actions/vinculos.ts    # convites, vínculos direcionais, bloqueio (Fase 4)
├── lib/actions/localizacao.ts # compartilhar/parar/listar localização, autorização por objeto (Fase 5)
├── mobile/                    # app Expo Android: login, perfil, pessoas e mapa
├── releases/android/          # APKs de teste por versão (Fase 6, distribuição via WhatsApp, sem loja)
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
        botão "Sair" → sairAction (lib/actions/auth.ts) → signOut({redirectTo:"/"})
Sidebar (menu lateral, clique troca o conteúdo da área principal; a partir de
   2026-12-26, RN-PERM-009, cada item só aparece se a conta tem a permissão
   correspondente habilitada):
   ├── Visão Geral (T-06) — dashboard com indicadores reais (sempre visível)
   ├── Mapa (T-02) — exige permissão "mapa"
   ├── Pessoas (T-03) — exige permissão "vinculos"
   ├── Perfil (T-04) — exige permissão "perfil"
   └── Configurações (T-05) — só papel=admin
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
   → lista TODAS as contas já logadas ao menos uma vez (RN-PERM-008,
     correção 2026-12-26 — antes só listava as pendentes), com selo
     "Aguardando liberação" nas que têm alguma permissão desligada
   → liga/desliga permissão de uma conta
   → grava auditoria, efeito imediato na próxima checagem (ADR-007)

Admin inicial: NUNCA criado pelo login. Só por
`scripts/provisionar-admin.mjs`, rodado manualmente (ADR-008).
```

Vínculos (Fase 4) e localização (Fase 5) já são reais. Perfil (dados da
própria conta) já é real desde a Fase 3.

## Fluxo de vínculos (Fase 4, RN-VINCULO-005/006/007)

```text
Pessoa A (/pessoas) → insere email de B → enviarConvite()
   ├── email sem conta ainda → convite pendente fica associado só ao email
   └── email já é conta → convite pendente associado à conta de B

B loga (agora ou depois) → resolverConvitesPendentes() liga o convite à
   conta de B pelo email, dentro de obterOuCriarConta (todo login)

B acessa /pessoas → vê o convite pendente de A
   ├── Recusa → status=recusado; A pode "solicitar novamente"
   └── Aceita → responderConvite(aceitar=true)
         ├── cria vinculos(sharer=B, observer=A) → A já vê localização de B
         └── se não existe vinculo(sharer=A, observer=B) ativo:
               cria automaticamente convites(tipo=solicitacao_reciproca,
               solicitante=B, destinatario=A) → aparece para A em /pessoas
                  ├── A aceita → cria vinculos(sharer=A, observer=B) → mútuo
                  └── A recusa/ignora → B pode "solicitar novamente"

Qualquer uma das partes → bloquearConta(outraConta)
   → desativa vinculos nos dois sentidos + recusa convites pendentes entre
     as duas + impede novos convites/solicitações enquanto durar — tudo
     silenciosamente (RN-VINCULO-004 estendida ao bloqueio)
   → desbloquear() apenas remove a restrição, não recria vínculos antigos

Sidebar mostra contagem de convites pendentes ao lado de "Pessoas"
   (contarConvitesPendentes, notificação só in-app — sem email/push nesta
   fase); Visão Geral (T-06) mostra card "Pessoas Vinculadas" com o resumo.
```

## Fluxo de localização (Fase 5, RN-MAPA-001/002/003/004/005)

```text
Conta com permissão "mapa" → /mapa → CompartilharLocalizacao (toggle)
   ├── Liga → navigator.geolocation.watchPosition() no navegador
   │     → a cada posição nova (throttle ~10s) → atualizarMinhaLocalizacao()
   │     → upsert em localizacoes (uma linha por conta, chave = conta_id)
   └── Desliga → pararCompartilhamento() → DELETE da própria linha
         → quem observava para de ver o marcador imediatamente (RN-MAPA-004)

Conta com vínculo ativo como observer → /mapa → MapaVinculosClient
   → listarLocalizacoesVisiveis() (JOIN vinculos WHERE observer_conta_id = eu
     AND ativo = true) → autorização por objeto (RN-MAPA-005), nunca uma
     consulta geral de posições
   → MapaVinculos (Leaflet + OpenStreetMap) renderiza um marcador por pessoa,
     com popup de nome + "última atualização"
   → polling a cada 20s enquanto a página estiver aberta (sem WebSocket/SSE,
     ADR-016) — "tempo real" aqui é busca periódica, não push

revogarVinculo() (já existente, Fase 4) já basta para aquele observer
   específico parar de ver a posição — nenhuma lógica adicional precisa
   tocar em `localizacoes`.

Escopo histórico da Fase 5 (2026-12-26): só web. A implementação nativa foi
concluída depois em 2026-12-28; autenticação Expo/EAS e teste do APK continuam
pendentes.
```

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
- 2026-12-26 — Fase 4: `/pessoas` deixa de ser shell e passa a ser a tela
  real de vínculos; novo fluxo de convite/aceite/reciprocidade/bloqueio
  documentado; Sidebar ganha contagem de convites pendentes; Visão Geral
  ganha card "Pessoas Vinculadas".
- 2026-12-26 — Correções pós-deploy: Sidebar passa a filtrar itens por
  permissão da conta (RN-PERM-009); `/configuracoes` passa a listar todas as
  contas, não só as pendentes (RN-PERM-008); `sairAction` passa a redirecionar
  sempre para `/` (antes voltava para a página onde "Sair" foi clicado).
- 2026-12-26 — `/configuracoes` ganha busca por email + accordion
  (`ListaContasPermissoes`, RN-PERM-010), pensando em telas com muitas
  contas. Alterar papel (usuario/admin) pela interface foi pedido junto,
  mas recusado pelo usuário ao ser perguntado — RN-AUTH-007 inalterada.
- 2026-12-26 — Fase 5 (Mapa): `/mapa` deixa de ser shell e passa a ter
  compartilhamento real de localização (Leaflet + OpenStreetMap, polling);
  novo `lib/actions/localizacao.ts` e `components/mapa/`; nova tabela
  `localizacoes`. Autorização por objeto via vínculo ativo (RN-MAPA-005).
- 2026-12-26 — Fase 6 (escopo decidido): novo `releases/android/`, convenção
  de versão + distribuição manual de APK via WhatsApp, sem loja por
  enquanto; iOS fora de escopo desta etapa.
# Camada mobile (atualização 2026-12-28)

`mobile/app/` contém rotas Expo Router; `mobile/lib/` contém cliente HTTP,
sessão segura e tarefa de localização em segundo plano. `app/api/mobile/`
expõe endpoints autenticados para Google, perfil, convites/vínculos e posições.
O backend reusa as regras de autorização existentes.

