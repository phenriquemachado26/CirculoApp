# Progresso — CírculoApp

Estado exato do projeto e backlog. Atualizado em **toda** tarefa concluída —
é o documento que permite a qualquer ferramenta (incluindo Codex, fora desta
sessão) retomar o trabalho sem reconstruir contexto perdido.

## Estado atual

- **Atualização 2026-12-29 — login Android**: a tela do Google revelou `Erro 400: invalid_request` no fluxo de navegador. O esquema de redirecionamento customizado usado pelo `expo-auth-session` não é aceito pelo Google no Android; login migrado para `@react-native-google-signin/google-signin` 13.2.0 com ID token Web validado pelo backend. APK V01.0.2 abriu o seletor nativo no moto g(8) power sem exceção. A conta oferecida pelo telefone (`phenriquemachado26projetos@gmail.com`) não coincide com o endereço testado no chat (`phenriquemachado26@gmail.com`), então nenhuma conta foi selecionada.
- **Verificação de código e dispositivo 2026-12-29**: typecheck mobile e
  exportação Android (934 módulos) passaram. APK V01.0.2:
  `releases/android/V01.0.2/CirculoApp-V01.0.2.apk` (64.177.523 bytes;
  SHA-256 `CD5C76C981CECA35ABCCD1A107EFCAC780FE4F898E2581C4457844D15FD9F7C2`).
  Instalado no telefone (`versionCode 3`, `versionName 1.0.2`) e copiado para
  `Download/App/Circulo`; o seletor nativo abriu e a exceção OAuth anterior não
  apareceu.
  A configuração gratuita consultada na Expo
  informa 15 builds Android mensais no plano Free.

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
- **Fase 3 (Perfil e personalização)**: **concluída e publicada no GitHub**
  (commit `4904167`, branch `main`) — Validator e Security Specialist
  aprovaram (Validator rejeitou uma vez por falta de testes, corrigido e
  reaprovado). Implementada diretamente por mim
  (sem delegar a Coder), dado o histórico de problemas do subagente nas
  fases anteriores e o risco elevado de cada push desde ADR-010. Escopo:
  migração `db/migrations/002-perfis.sql`; `lib/perfil/avatares.ts` (10
  avatares fixos); `verificarPermissao` com bypass para admin na própria
  conta (RN-PERM-006); Server Actions `obterPerfil`/`atualizarPerfil`
  (`lib/actions/perfil.ts`); componentes `RequerLogin` e `PerfilForm`; as
  quatro telas protegidas (Mapa/Pessoas/Perfil/Configurações) passaram a
  exigir login antes de qualquer conteúdo (RN-AUTH-008, revoga RN-PERM-004).
  Além do escopo original do plano, o usuário pediu, em mensagens
  intercaladas durante a implementação, um redesenho da tela inicial
  (`app/page.tsx`, T-01) como tela de login em duas colunas — feito usando
  só os tokens de cor já existentes em `app/globals.css`, com `Header`
  oculto nessa rota. Documentação completa sincronizada (ver tabela no
  resumo da tarefa).
- **Navegação lateral, header de identidade e Visão Geral (2026-12-26)**:
  **concluída**, Validator e Security Specialist aprovaram de primeira
  (subagentes Sonnet independentes). Implementada diretamente por mim.
  Escopo: `app/layout.tsx` decide o shell (Header+Sidebar) por sessão, não
  mais por rota (ADR-012); novo `components/Sidebar.tsx` (menu lateral,
  responsivo); `Header` reescrito (identidade — avatar/nome/email/papel —
  + logout via nova Server Action `lib/actions/auth.ts`, logo sempre
  apontando para `/visao-geral`); catálogo de avatares trocado de 10 ícones
  de natureza para 15 papéis familiares (RN-PERFIL-004 revisada); perfil
  pré-preenche o nome com o da conta Google quando ainda não há perfil salvo
  (RN-PERFIL-006); permissões do admin passam a ser persistidas como
  habilitadas no banco, não só bypass em runtime (RN-PERM-007, self-heal em
  `lib/auth/contas.ts` + `scripts/provisionar-admin.mjs`); novo dashboard
  `/visao-geral` (T-06) com indicadores reais (conta, permissões, perfil
  preenchido, e contagens agregadas do sistema para admin via nova Server
  Action `obterEstatisticasSistema`); cores hardcoded de
  `app/configuracoes/page.tsx` padronizadas para os tokens do design system;
  padding lateral reduzido em todas as páginas pós-login. 13 novos testes
  (`tests/unit/contas.test.ts`, `tests/unit/permissoes-acao.test.ts`).
- **Fase 4 (Vínculos) + melhorias de UI (2026-12-26)**: **concluída e
  publicada no GitHub** (commit `8fc809d`, branch `main` — dispara deploy
  real na Hostinger, ADR-010; `db/migrations/003-vinculos.sql` ainda
  **precisa ser aplicada manualmente** via phpMyAdmin, ver pendências
  abaixo).
  Validator e Security Specialist aprovaram após 1 rodada de correção cada
  (Validator: faltavam testes de caminho feliz de bloqueio/desbloqueio e de
  direcionalidade de `listarVinculos`; Security Specialist: `enviarConvite`
  vazava parcialmente se o email já tinha conta/vínculo via mensagem e
  contagem de consultas diferentes — ambos corrigidos, testes/lint/
  typecheck/build reverificados). Implementada diretamente por mim. Escopo:
  migração `db/migrations/003-vinculos.sql` (`convites`, `vinculos`,
  `bloqueios`); módulo `lib/actions/vinculos.ts` completo (convite por
  email mesmo antes de a conta existir, aceite/recusa, reciprocidade
  automática, revogação, bloqueio/desbloqueio, contagem para badge);
  `lib/auth/contas.ts` ganhou `resolverConvitesPendentes` (roda em todo
  login); `app/pessoas/page.tsx` reescrita (shell → tela real); novo
  `components/pessoas/ConviteForm.tsx`; Sidebar/Header/layout ganharam badge
  de convites pendentes; Visão Geral ganhou card "Pessoas Vinculadas".
  Melhorias de UI pedidas junto: espaçamento lateral reduzido/padrão
  ampliado (`px-4 py-6 sm:px-6 lg:px-8`, `max-w-5xl`/`max-w-6xl` nas telas
  com lista, `max-w-3xl` no Perfil) e campos reorganizados em grid
  (nome/apelido do Perfil lado a lado; permissões de `Configuracoes` em
  `sm:grid-cols-3`). 20 novos testes (`tests/unit/vinculos.test.ts`) +
  ajuste de 2 testes pré-existentes (`tests/unit/contas.test.ts`, que
  passaram a esperar a chamada extra de `resolverConvitesPendentes`).
  Documentação sincronizada nos 11 documentos de governança (RN-VINCULO-005
  a 008, ADR-013, E-CONVITE/E-VINCULO/E-BLOQUEIO).

- **Correções pós-deploy a partir de testes reais do usuário em produção
  (2026-12-26, mesmo dia da Fase 4)**: **concluída e publicada no GitHub**
  (commit `ac4d156`, branch `main` — dispara deploy real na Hostinger,
  ADR-010). Cinco bugs reportados um a um
  pelo usuário testando com duas contas Google reais
  (`phenriquemachado26@gmail.com` admin, `phenriquemachado26projetos@gmail.com`
  segunda conta): (1) botões Aceitar/Recusar/Bloquear/Desbloquear em
  `/pessoas` pareciam "sem efeito" — causa raiz: faltava `revalidatePath`
  após a Server Action, então o Router Cache do cliente mantinha a versão
  antiga da página (a mutação sempre funcionou) — corrigido em
  `lib/actions/vinculos.ts` (ADR-014); (2) `/configuracoes` não mostrava uma
  conta já totalmente liberada — causa raiz: `listarContasPendentes` filtrava
  só contas com permissão pendente, contradizendo RN-PERM-008 — renomeada
  para `listarTodasContas`, sem filtro, com selo "Aguardando liberação" por
  conta; (3) pedido direto do usuário: Sidebar não deve exibir item de menu
  sem a permissão correspondente (nova RN-PERM-009); (4) "Sair" levava de
  volta para a página atual (ex.: `/pessoas`) em vez da tela de login
  principal — corrigido com `signOut({ redirectTo: "/" })`; (5) o seletor de
  conta Google não aparecia mais (login direto na última conta usada),
  atrapalhando testar com duas contas — corrigido com
  `authorization: { params: { prompt: "select_account" } }` em
  `auth.config.ts`. 48/48 testes passando (3 novos em `tests/unit/
  sidebar.test.tsx`, 2 novos em `tests/unit/permissoes-acao.test.ts`, mocks de
  `next/cache` adicionados onde `revalidatePath` é exercitado). Documentação
  sincronizada nos 11 documentos de governança.

- **Melhorias em Configurações: busca + accordion (2026-12-26)**:
  **concluída e publicada no GitHub** (commit `74b12f0`, branch `main` —
  dispara deploy real na Hostinger, ADR-010).
  Pedido do usuário continha duas partes: (1) permitir alterar o papel
  (usuario ↔ admin) de uma conta pela própria interface — **recusado pelo
  usuário** ao ser perguntado (`AskUserQuestion`), já que isso contradizia a
  regra `confirmada` RN-AUTH-007 ("promoção só via script manual"); mantido
  como está, sem mudança; (2) campo de busca por email + accordion (cada
  conta só mostra o grid de permissões quando expandida, clicando no
  email; expandir uma recolhe a anterior) — implementado como novo
  `components/configuracoes/ListaContasPermissoes.tsx` (Client Component),
  com `app/configuracoes/page.tsx` pré-renderizando o conteúdo de cada
  conta no servidor e passando como `children`/prop para o componente
  cliente alternar visibilidade. Nova regra RN-PERM-010. 5 testes novos
  (`tests/unit/lista-contas-permissoes.test.tsx`), 53/53 no total.
  lint/typecheck/test/build reverificados.

- **Fase 5 (Mapa) — web, 2026-12-26**: **concluída e publicada no GitHub**
  (commit `333f124`, branch `main` — dispara deploy real na Hostinger,
  ADR-010). Decisões de arquitetura (provedor de
  mapa, mecanismo de atualização, escopo, comportamento ao pausar)
  confirmadas via `AskUserQuestion` antes de implementar — ver ADR-016 em
  `docs/Arquitetura.md`. Escopo: nova migração
  `db/migrations/004-localizacao.sql` (tabela `localizacoes`, uma linha por
  conta compartilhando agora); novo módulo `lib/actions/localizacao.ts`
  (`atualizarMinhaLocalizacao`, `pararCompartilhamento`,
  `minhaLocalizacaoAtual`, `listarLocalizacoesVisiveis` — autorização por
  objeto via vínculo ativo, RN-MAPA-005); `app/mapa/page.tsx` reescrita de
  shell para tela real; novos `components/mapa/CompartilharLocalizacao.tsx`
  (toggle, captura via `navigator.geolocation.watchPosition`) e
  `MapaVinculosClient`/`MapaVinculos` (Leaflet + OpenStreetMap, polling a
  cada 20s). Novas dependências: `leaflet`, `react-leaflet`,
  `@types/leaflet`. 8 testes novos (`tests/unit/localizacao.test.ts`),
  61/61 no total. lint/typecheck/test/build reverificados (build confirma
  que a mitigação de SSR do Leaflet funciona — sem `window is not
  defined`). **Limitação conhecida**: teste visual completo do mapa em
  produção (login Google real + GPS real do navegador) não foi possível
  localmente — mesma limitação de sempre (MySQL da Hostinger é
  loopback-only). App nativo (`mobile/`) continua fora de escopo — ver
  backlog da Fase 5 abaixo.

- **Fase 6 — escopo decidido + estrutura de releases (2026-12-26)**: em
  resposta à pergunta "é possível testar com usuários reais sem loja?", o
  usuário decidiu restringir a Fase 6 a Android nesta etapa (ver resposta
  completa registrada na conversa — Android permite instalar um APK direto,
  sem conta de desenvolvedor nem revisão; iOS não tem equivalente livre,
  o mínimo ainda é TestFlight + conta Apple Developer Program paga).
  Criada a estrutura `releases/android/<versão>/` (convenção `V<major
  2-dígitos>.<minor>`, ex. `V01.0`, `V01.1`, `V02.0`), cada pasta com o
  `.apk` daquela versão + um `README.txt` em linguagem simples com o que
  mudou. `.apk` fica fora do Git (`*.apk` em `releases/**` no
  `.gitignore`) para não inflar o repositório com binários — só a
  estrutura de pastas e os `README.txt` são versionados. Criada a pasta
  `V01.0`; no momento da decisão a implementação do app ainda não começara.
  O app e o APK assinado foram gerados em 2026-12-28.
  **Requisito adicional do usuário**:
  quem já tiver uma versão instalada deve conseguir atualizar clicando no
  link do `.apk` novo, sem desinstalar a anterior primeiro — documentado em
  `releases/android/README.md` e `docs/Infraestrutura.md`: exige manter
  entre builds o mesmo `package` (`com.circuloapp.mobile`, já fixo em
  `mobile/app.json`), a mesma assinatura/keystore do EAS (nunca resetar via
  `eas credentials`) e `versionCode` sempre crescente (`"appVersionSource":
  "remote"` em `eas.json`, a criar no primeiro build real).

## Backlog (próximos passos, nesta ordem)

1. Fase 1 — Fundação publicável: scaffold Next.js/Tailwind/shadcn/ui, home
   responsiva, navegação demonstrativa (shells, sem dados reais), 404, CI,
   `server.js`, scaffold `mobile/` Expo. **Sem deploy real.**
2. Fase 2 — Identidade e acesso: NextAuth.js (Google), conta idempotente,
   painel de permissões, auditoria; + OAuth mobile e biometria local no app
   nativo.
3. ~~Fase 3 — Perfil e personalização: campos opcionais, 10 avatares,
   acessibilidade.~~ **Concluída (2026-12-26)**.
4. ~~Fase 4 — Vínculos: convites, consentimento direcional, notificações,
   bloqueio, revogação.~~ **Concluída (2026-12-26)**, notificação só in-app
   (sem email/push) e apelido/avatar por vínculo fora de escopo. Telas nativas
   correspondentes implementadas em 2026-12-28; falta validação em dispositivo.
5. ~~Fase 5 — Mapa (web): schema de localização, API com autorização por
   objeto, atualização em tempo real (polling).~~ **Concluída, só web
   (2026-12-26)**. Pendente, fora do escopo desta entrega: permissões de
   fila de envio offline e testes em dispositivo físico (dependem do APK e
   dispositivos de teste).
6. Fase 6 — App nativo Android funcional (login Google, perfil, pessoas
   vinculadas, mapa com localização em segundo plano real) + distribuição
   manual de APK pelo WhatsApp (`releases/android/`), sem Play Store nem
   App Store por enquanto. **Decisão do usuário (2026-12-26)**: restringir
   a Android nesta etapa para validar com usuários reais sem o custo/
   processo de revisão de loja; iOS fica para quando/se a conta Apple
   Developer Program for comprada. PWA/passkeys web seguem fora de escopo
   desta etapa (eram parte do escopo original da Fase 6, ainda não
   decididos). Código nativo e API implementados; APK V01.0.2 instalado no
   moto g(8) power. Falta concluir o consentimento com a conta correta no
   seletor nativo; rotas móveis publicadas na Hostinger.
7. Fase 7 — Preparação operacional: segurança, privacidade, retenção, backups,
   observabilidade, carga, piloto consentido.

## Pendências que bloqueiam publicação (não bloqueiam desenvolvimento)

- Confirmar domínio/subdomínio pretendido na Hostinger (bloqueia só o deploy
  real, não o push para o GitHub).
- Confirmar o plano Hostinger exato (nome do plano, recursos).
- Criar conta Apple Developer Program e Google Play Developer antes da
  submissão às lojas (Fase 6) — ver `docs/Arquitetura.md`, ADR-004.
- ~~**Fase 3**: aplicar `db/migrations/002-perfis.sql` contra o MySQL de
  produção da Hostinger.~~ **Resolvido (2026-12-26)**: usuário rodou as
  migrações via phpMyAdmin; tabelas `contas`/`permissoes`/`auditoria`/
  `perfis` confirmadas existentes em produção.
- ~~**Fase 3**: promover `phenriquemachado26@gmail.com` a admin em
  produção.~~ **Resolvido (2026-12-26)**: primeiro login real em produção
  confirmado funcionando, conta já aparece com `papel: admin` na sessão
  (promoção já havia sido feita por via própria do usuário, sem precisar
  de ação adicional nesta tarefa).
- ~~**Fase 4**: aplicar `db/migrations/003-vinculos.sql` contra o MySQL de
  produção da Hostinger.~~ **Resolvido (confirmado pelo usuário em
  2026-12-26)**: migração aplicada em produção.
- ~~**Fase 5**: aplicar `db/migrations/004-localizacao.sql` contra o MySQL
  de produção da Hostinger.~~ **Resolvido (confirmado pelo usuário em
  2026-12-26)**: migração aplicada em produção; `/mapa` já pode funcionar
  de verdade lá.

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
| 2026-12-26 | Fase 3 — Perfil e personalização (login exigido nas 4 telas, formulário real de perfil com 10 avatares, bypass de permissão do admin, redesenho da tela de login) | Implementado diretamente por mim; lint/typecheck/test/build reverificados a cada mudança relevante |
| 2026-12-26 | Fase 3 — Validator e Security Specialist independentes (subagentes Sonnet) | Security Specialist: APPROVED de primeira. Validator: REJECTED (sem testes cobrindo RN-PERM-006 e RN-PERFIL-001/004/005) → corrigido: `tests/unit/perfil.test.ts` criado (10 casos: bypass de admin, guarda de autenticação, campos vazios, limites de tamanho, avatar inválido, contaId sempre da sessão, erro genérico sem vazar detalhe); rastreabilidade arquivo+teste adicionada em `docs/RegrasNegocio.md`. lint/typecheck/test (17/17) reverificados. Validator reavaliado: APPROVED |
| 2026-12-26 | Fase 3 — commit e push final | lint/typecheck/test (17/17)/build reverificados por mim uma última vez antes do push. Commit `4904167` em `main`, push para `https://github.com/phenriquemachado26/CirculoApp.git` (`fa71822..4904167`) — dispara deploy real na Hostinger (ADR-010) |
| 2026-12-26 | Incidente: primeiro login real em produção falhou em cascata (3 variáveis de ambiente erradas: `AUTH_URL`, `MYSQL_USER`/`MYSQL_HOST`, `MYSQL_DATABASE` — todas copiadas do `.env.local`, que usa placeholders de propósito) | Diagnosticado via log real do Node.js no hPanel (pedido ao usuário); cada variável corrigida uma a uma no painel da Hostinger pelo usuário. Login funcionou no final (conta `phenriquemachado26@gmail.com`, já `papel: admin`) |
| 2026-12-26 | Bug de UX descoberto no primeiro login real: `Header` ficava oculto em toda a rota `/`, inclusive para quem já estava autenticado — home virava beco sem saída (sem cabeçalho e sem a antiga grade de links, já removida) | Corrigido: `Header` ganhou prop `temSessao` (calculada em `layout.tsx` via `auth()`); só se esconde em `/` quando NÃO há sessão. lint/typecheck/test (17/17)/build reverificados |
| 2026-12-26 | Navegação lateral (Sidebar), header de identidade, catálogo de 15 avatares familiares, permissões do admin persistidas (RN-PERM-007), dashboard Visão Geral (T-06) | Implementado diretamente por mim; lint/typecheck/test (23/23)/build reverificados; CSS novo confirmado compilado (`npm start` + inspeção do CSS gerado). Validator: APPROVED de primeira. Security Specialist: APPROVED de primeira (observação não bloqueante: leituras novas sem try/catch, mesmo padrão pré-existente de `obterPerfil`). Commit `04a175a` em `main`, push para `https://github.com/phenriquemachado26/CirculoApp.git` |
| 2026-12-26 | Bug visto pelo usuário no deploy real: logar e acessar `/` mostrava de novo a tela de marca/login (agora duplicando o logo do novo `Header`/`Sidebar` em volta) | Corrigido: `app/page.tsx` redireciona (`redirect("/visao-geral")`) conta autenticada, removido o branch antigo "Bem-vindo(a) de volta"/Sair (já coberto pelo `Header`). lint/typecheck/test/build reverificados. Commit `039eb11` em `main`, push para `https://github.com/phenriquemachado26/CirculoApp.git` |
| 2026-12-26 | Fase 4 — Vínculos (convites, aceite direcional, reciprocidade automática, bloqueio/desbloqueio, revogação, badge de pendências) + melhorias de UI (espaçamento lateral, organização de campos) | Fluxo de negócio detalhado pelo usuário via `AskUserQuestion` antes de implementar. Implementado diretamente por mim: migração `003-vinculos.sql`, `lib/actions/vinculos.ts`, `lib/auth/contas.ts` (`resolverConvitesPendentes`), `app/pessoas/page.tsx` reescrita, `ConviteForm`, badge na Sidebar/Header/Visão Geral, reorganização de espaçamento/grid em Mapa/Perfil/Configurações/Visão Geral. 20 testes novos + 2 ajustados. lint/typecheck/test (43/43)/build verificados |
| 2026-12-26 | Fase 4 — Validator e Security Specialist independentes (subagentes Sonnet) | Validator: REJECTED (sem teste de caminho feliz de `bloquearConta`/`desbloquear` nem de direcionalidade de `listarVinculos`) → `tests/unit/vinculos.test.ts` ganhou os 3 casos faltantes. Security Specialist: REJECTED severidade média (`enviarConvite` vazava, por mensagem e por contagem de consultas diferentes, se o email já tinha conta/vínculo ativo — violação pontual de RN-VINCULO-004) → mensagem de sucesso unificada e consultas equalizadas entre os ramos (sentinela de conta inexistente), com teste de regressão comparando os três cenários. lint/typecheck/test (43/43)/build reverificados após cada correção |
| 2026-12-26 | Fase 4 — commit e push final | lint/typecheck/test (43/43)/build reverificados por mim uma última vez antes do push. Commit `8fc809d` em `main`, push para `https://github.com/phenriquemachado26/CirculoApp.git` (`c669d90..8fc809d`) — dispara deploy real na Hostinger (ADR-010). Migração `003-vinculos.sql` ainda precisa ser aplicada manualmente via phpMyAdmin |
| 2026-12-26 | Correção: `db/migrations/003-vinculos.sql` rejeitada pelo editor SQL do phpMyAdmin (5 erros nas linhas de `CHECK` sem nome) | Corrigido nomeando as três constraints `CHECK` com `CONSTRAINT chk_... CHECK (...)` |
| 2026-12-26 | Correções pós-deploy: botões de vínculo "sem efeito" (faltava `revalidatePath`), `/configuracoes` escondendo contas já liberadas (RN-PERM-008), Sidebar sem filtro por permissão (nova RN-PERM-009), logout voltando para a página atual em vez da Home, Google sem seletor de conta | Implementado diretamente por mim a partir de 5 bugs reportados um a um pelo usuário testando em produção com duas contas Google; lint/typecheck/test (48/48)/build reverificados; documentação sincronizada nos 11 documentos de governança. Commit `ac4d156` em `main`, push para `https://github.com/phenriquemachado26/CirculoApp.git` (`9d98ee1..ac4d156`) — dispara deploy real na Hostinger (ADR-010) |
| 2026-12-26 | Configurações: busca por email + accordion (RN-PERM-010); alterar papel usuario/admin pela interface foi recusado pelo usuário via `AskUserQuestion` (mantém RN-AUTH-007) | Novo `components/configuracoes/ListaContasPermissoes.tsx`; 5 testes novos, 53/53 no total; lint/typecheck/test/build reverificados; documentação sincronizada. Commit `74b12f0` em `main`, push para `https://github.com/phenriquemachado26/CirculoApp.git` (`753da9c..74b12f0`) — dispara deploy real na Hostinger (ADR-010) |
| 2026-12-26 | Fase 5 — Mapa (só web): schema de localização, Server Actions com autorização por objeto, tela real com Leaflet/OpenStreetMap e polling | Decisões de arquitetura confirmadas via `AskUserQuestion` antes de implementar (ADR-016). Implementado diretamente por mim: `db/migrations/004-localizacao.sql`, `lib/actions/localizacao.ts`, `app/mapa/page.tsx` reescrita, `components/mapa/` (CompartilharLocalizacao, MapaVinculosClient/MapaVinculos). 8 testes novos, 61/61 no total. lint/typecheck/test/build reverificados (build confirma mitigação de SSR do Leaflet). Teste visual real (login Google + GPS) não possível localmente. Commit `333f124` em `main`, push para `https://github.com/phenriquemachado26/CirculoApp.git` (`992921c..333f124`) — dispara deploy real na Hostinger (ADR-010) |
| 2026-12-28 | Fase 6 — APK Android V01.0 gerado pelo EAS | Build `36668f24-07c2-47a2-a8a5-b77c91797560` concluído no perfil `preview`, `versionCode 1`; APK salvo em `releases/android/V01.0/CirculoApp-V01.0.apk` (64.088.818 bytes). Client ID Android já está configurado na Hostinger; falta publicar as rotas mobile |
| 2026-12-28 | Fase 6 — correção e validação do APK no moto g(8) power | Logcat identificou `Cannot find native module 'ExpoApplication'`; alinhado `expo-auth-session` ao SDK 52 e incluído `expo-application` como dependência direta. Build EAS `e2c7cc40-e372-41f1-879e-2ce20a148f89`, versão 1.0.1 / `versionCode 2`, instalada via USB e processo confirmou-se ativo sem crash. APK copiado também a `Download/App/Circulo` no dispositivo |
| 2026-12-29 | Fase 6 — OAuth Android nativo | Substituído o redirecionamento `expo-auth-session` após Google retornar `invalid_request`; build EAS `f92258c4-ad19-454c-8f3b-d70d9aed839b`, versão 1.0.2 / `versionCode 3`, instalado e seletor Google nativo aberto. Conta presente no aparelho difere da conta indicada pelo usuário, portanto o consentimento/login ainda aguarda seleção da conta pretendida |
| 2026-12-26 | Fase 6 — escopo decidido (só Android, distribuição manual via WhatsApp, sem loja) + estrutura `releases/android/<versão>/` criada | `.apk` fora do Git, atualização in-place; app nativo implementado em 2026-12-28 |
| 2026-12-26 | Usuário confirmou: migrações `003-vinculos.sql` e `004-localizacao.sql` já aplicadas em produção | Pendências removidas de `docs/Infraestrutura.md` e `docs/Progresso.md` (backlog); `/mapa` e `/pessoas` já têm as tabelas necessárias em produção |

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
- 2026-12-26 — Fase 3 implementada (login exigido nas 4 telas via
  `RequerLogin`, bypass de permissão do admin na própria conta, formulário
  real de perfil com 10 avatares, tela de login redesenhada em duas
  colunas); documentação sincronizada nos 11 documentos de governança.
- 2026-12-26 — Primeiro login real em produção: diagnosticado e corrigido
  pelo usuário, com minha orientação, uma cascata de 3 variáveis de
  ambiente erradas no painel da Hostinger; bug de UX do `Header` oculto
  para usuário autenticado corrigido; `scripts/provisionar-admin.mjs` e a
  migração `002-perfis.sql` confirmados já aplicados.
- 2026-12-26 — Navegação lateral + header de identidade + Visão Geral:
  `app/layout.tsx` passa a decidir o shell por sessão, não por rota
  (ADR-012); `Sidebar` novo; `Header` reescrito com identidade e logout;
  catálogo de avatares revisado (15 papéis familiares); permissões do admin
  persistidas (RN-PERM-007); dashboard `/visao-geral` novo (T-06);
  documentação sincronizada nos 11 documentos de governança.
- 2026-12-26 — Correção pós-deploy: `/` passa a redirecionar conta
  autenticada para `/visao-geral`, eliminando a tela de marca/login
  duplicada que aparecia dentro do novo shell.
- 2026-12-26 — Fase 4 (Vínculos) implementada e corrigida após revisão:
  convite por email, aceite/recusa, reciprocidade automática, bloqueio/
  desbloqueio, revogação, badge de pendências; espaçamento lateral e
  organização de campos revisados em todas as telas pós-login; correção de
  anti-enumeração em `enviarConvite` após achado do Security Specialist.
- 2026-12-26 — Correções pós-deploy (ADR-014, ADR-015, RN-PERM-008 revisada,
  RN-PERM-009 nova): `revalidatePath` adicionado a todas as mutações de
  vínculos/permissões; `/configuracoes` passa a listar todas as contas;
  Sidebar passa a filtrar por permissão; logout e seletor de conta Google
  corrigidos; documentação sincronizada nos 11 documentos de governança.
- 2026-12-26 — RN-PERM-010: busca por email + accordion em Configurações
  (`ListaContasPermissoes`); pedido de alterar papel pela interface recusado
  pelo usuário ao ser perguntado, RN-AUTH-007 inalterada.
- 2026-12-26 — Fase 5 (Mapa, só web) implementada: Leaflet + OpenStreetMap,
  polling periódico, schema `localizacoes`, autorização por objeto via
  vínculo ativo (RN-MAPA-004/005, ADR-016); documentação sincronizada nos
  11 documentos de governança.
- 2026-12-26 — Fase 6: escopo decidido (só Android, distribuição manual via
  WhatsApp, sem loja); estrutura `releases/android/<versão>/` criada
  (`.apk` fora do Git via `.gitignore`, `README.txt` por versão como
  changelog simples); só `V01.0` criada como placeholder (app nativo ainda
  não implementado); requisito de atualização in-place (sem desinstalar a
  versão anterior) documentado: mesmo `package`, mesma assinatura/keystore
  EAS e `versionCode` sempre crescente.
- 2026-12-26 — Confirmado pelo usuário: migrações `003-vinculos.sql` e
  `004-localizacao.sql` já aplicadas em produção; pendências removidas.
