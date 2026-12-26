# Regras de Negócio — CírculoApp

Memória viva das regras de negócio, tela por tela e entidade por entidade. Fonte
primária das regras abaixo: `CirculoApp_Prompt_Mestre_e_Historias_de_Usuario.txt`
(documento fornecido pelo usuário, versão 1.0, 25/12/2026) — aprovado pelo usuário
como base de implementação ao autorizar as Fases 0-1.

Status possíveis: `confirmada`, `⚠ inferida`, `a definir`, `revogada`.

## Autenticação (RN-AUTH)

- **RN-AUTH-001** `confirmada` — Login via Google OAuth 2.0/OpenID Connect; a
  identidade estável é o `sub` do Google, nunca o email isolado. Implementação a
  partir da Fase 2.
- **RN-AUTH-002** `confirmada` — Primeiro login cria conta idempotente, papel
  "Usuário", com as três funcionalidades (perfil, vínculos, mapa) negadas por
  padrão.
- **RN-AUTH-003** `confirmada` — Login repetido nunca redefine permissões já
  concedidas ou negadas.
- **RN-AUTH-004** `confirmada` — Token inválido é rejeitado sem criar conta.
- **RN-AUTH-005** `confirmada` — Administrador inicial é provisionado por
  procedimento seguro manual; o primeiro visitante nunca é promovido
  automaticamente.

## Permissões (RN-PERM)

- **RN-PERM-001** `confirmada` — RBAC com três permissões individuais por conta
  (Meu perfil, Pessoas vinculadas, Mapa) + papel Administrador, que gerencia
  Configurações sem acesso automático a localização ou vínculos alheios.
- **RN-PERM-002** `confirmada` — Autorização é aplicada no servidor em toda
  operação, nunca só na interface.
- **RN-PERM-003** `confirmada` — Revogar uma permissão interrompe imediatamente
  operações e assinaturas relacionadas.
- **RN-PERM-004** `revogada` (2026-12-26) — Usuário sem permissões navegava por
  telas demonstrativas mesmo sem sessão. Revogada na Fase 3: substituída por
  RN-AUTH-008 (login é exigido antes de qualquer conteúdo de
  Mapa/Pessoas/Perfil/Configurações, não apenas antes de ações funcionais).
- **RN-PERM-006** `confirmada` (Fase 3) — O papel Administrador tem as três
  permissões individuais (perfil, vínculos, mapa) liberadas automaticamente
  para a **própria conta**, sem depender de outro admin habilitá-las. Isso não
  concede visibilidade sobre dados de outras contas: vínculos, localização e
  perfil de terceiros continuam exigindo vínculo e consentimento normais
  (RN-VINCULO-001/002, RN-PRIV-002, inalteradas). Rastreabilidade:
  `lib/auth/permissoes.ts` (`verificarPermissao`) + `tests/unit/perfil.test.ts`
  ("Permissões — bypass do admin").
- **RN-PERM-007** `confirmada` (2026-12-26) — Além do bypass em runtime
  (RN-PERM-006), as três permissões de uma conta admin são persistidas como
  `habilitada = true` no banco — nunca ficam `false` "por baixo" enquanto o
  sistema finge liberação. Autocurativo: toda vez que uma conta já marcada
  `papel = admin` faz login, `obterOuCriarConta` garante (upsert idempotente)
  que as três linhas de `permissoes` estejam habilitadas; a promoção manual via
  `scripts/provisionar-admin.mjs` faz o mesmo no momento da promoção. Não
  afeta outras contas nem concede papel admin a ninguém — só persiste o estado
  de uma conta que já é admin. Rastreabilidade: `lib/auth/contas.ts`
  (`garantirPermissoesAdmin`) + `tests/unit/contas.test.ts`.

## Vínculos e consentimento (RN-VINCULO)

- **RN-VINCULO-001** `confirmada` — Vínculos são direcionais: B aceitar
  compartilhar com A nunca implica que A autorizou B a vê-lo (reciprocidade exige
  consentimento separado de A).
- **RN-VINCULO-002** `confirmada` — Vínculos não são transitivos nem visíveis a
  terceiros: se B vincula C, A não vê C, não é notificado sobre C e não pode
  inferir o vínculo B-C por nenhuma via (mapa, convites, notificações, API).
- **RN-VINCULO-003** `confirmada` — Apelido e avatar que A atribui a B são
  personalização privada de A; nunca revelados ou alterados por B ou C.
- **RN-VINCULO-004** `confirmada` — Convite duplicado, para si mesmo, expirado ou
  destinado a outra identidade é rejeitado ou tratado idempotentemente, sem
  vazar dados (ex.: não revelar se um email já possui conta).

## Mapa e localização (RN-MAPA)

- **RN-MAPA-001** `confirmada` — Localização é compartilhamento voluntário,
  iniciado e interrompido explicitamente pelo titular; revogação remove o
  marcador e interrompe a transmissão imediatamente, sem cache persistente no
  observador.
- **RN-MAPA-002** `confirmada` — MVP mostra apenas a última posição conhecida —
  sem histórico de trajetos, geofencing, alertas de deslocamento ou exportação.
- **RN-MAPA-003** `confirmada` — Permissão do sistema operacional é necessária
  mas não substitui o consentimento do titular dentro do app.

## Privacidade e promessas de rastreamento (RN-PRIV)

- **RN-PRIV-001** `confirmada` — Não prometer rastreamento permanente pelo
  navegador/PWA; diferenciar o que é garantido (app nativo, com background real,
  decisão registrada em ADR-004 de `docs/Arquitetura.md`) do que não é garantido
  (navegador com tela bloqueada).
- **RN-PRIV-002** `confirmada` — Administradores não podem conceder consentimento
  de localização em nome de titulares.

## Telas (T-NN)

- **T-01 — Página inicial (Fase 1)** `confirmada` (ajustada em 2026-12-26) —
  Visitante sem sessão vê página responsiva de login em duas colunas,
  identificação do produto e "Entrar com Google". Conta já autenticada que
  acessa `/` é redirecionada para `/visao-geral` (T-06) — depois que o
  app-shell (Header+Sidebar, ADR-012) passou a existir, não fazia sentido
  mostrar de novo a tela de marca/login (agora dentro do shell, duplicando o
  logo e escondendo o menu) só para repetir informação (email/papel) que já
  aparece no `Header` em qualquer tela. Rota inexistente mostra erro amigável
  com retorno à home. Não simular autenticação real.
- **T-02 — Mapa (shell, Fase 1→3)** `confirmada` — Sem sessão: `RequerLogin`
  (RN-AUTH-008). Com sessão e sem permissão: aviso de aguardando liberação
  (RN-PERM-005). Com permissão: shell ainda demonstrativo — mapa real e dados
  de localização entram na Fase 5.
- **T-03 — Pessoas vinculadas (shell, Fase 1→3)** `confirmada` — Sem sessão:
  `RequerLogin`. Com sessão e sem permissão: aviso de aguardando liberação.
  Com permissão: shell ainda demonstrativo — lista real de vínculos e convite
  funcional entram nas Fases 2–4 de vínculos (ainda não implementadas).
- **T-04 — Meu perfil (Fase 3, funcional)** `confirmada` — Sem sessão:
  `RequerLogin`. Com sessão e sem permissão: aviso de aguardando liberação.
  Com permissão: formulário real (`PerfilForm`) — nome de exibição, apelido e
  avatar (RN-PERFIL-001 a 005), email da conta exibido como somente leitura.
- **T-05 — Configurações (Fase 2, só visível a administrador)** `confirmada`
  — Sem sessão: `RequerLogin` (RN-AUTH-008). Com sessão e papel ≠ admin:
  mensagem de acesso restrito. Admin: painel funcional de permissões
  (habilitar/desabilitar por conta e funcionalidade), já implementado desde a
  Fase 2. A própria conta do admin não aparece mais como "pendente" nesta
  tela, pois RN-PERM-007 já persiste suas permissões como habilitadas.
- **T-06 — Visão Geral (dashboard, Fase 3)** `confirmada` (2026-12-26) — Sem
  sessão: `RequerLogin`. Com sessão, acessível a qualquer conta autenticada
  (não é uma das três funcionalidades com permissão individual — RN-PERM-001),
  mostrando apenas indicadores reais, nunca simulados: email, papel, data de
  criação da conta, status de cada funcionalidade (habilitada/aguardando
  liberação) e se o perfil já foi preenchido. Para admin, também contagens
  agregadas do sistema (total de contas, total com permissão pendente, total
  de admins) — nunca dados individuais de outras contas. É a rota para onde o
  ícone/logo "CírculoApp" do cabeçalho sempre aponta.

## Entidades (E-NOME)

- **E-CONTA** `confirmada` (Fase 2) — `contas(id, google_sub ÚNICO, email,
  email_verificado, papel enum[usuario,admin], estado, criado_em,
  atualizado_em)`. Ver `db/migrations/001-contas-permissoes-auditoria.sql` e
  `docs/Auth.md`.
- **E-PERMISSAO** `confirmada` (Fase 2) — `permissoes(conta_id, funcionalidade
  enum[perfil,vinculos,mapa], habilitada, responsavel_id, atualizado_em)`.
- **E-AUDITORIA** `confirmada` (Fase 2) — `auditoria(id, ator_id, acao,
  alvo_id, data, resultado)` — nunca grava token ou coordenada.
- **E-PERFIL** `confirmada` (Fase 3; catálogo de avatar revisado em
  2026-12-26) — `perfis(conta_id PK/FK→contas.id, nome_exibicao NULL, apelido
  NULL, avatar_slug NULL enum AV01-AV15, atualizado_em)`. Uma linha por conta,
  criada sob demanda (`INSERT ... ON DUPLICATE KEY UPDATE`). O enum do banco
  não restringe os valores (coluna é `VARCHAR`/string livre validada na
  aplicação); `AV01-AV15` é imposto por `lib/actions/perfil.ts` contra
  `AVATAR_SLUGS` de `lib/perfil/avatares.ts`. Ver `db/migrations/002-perfis.sql`.
- `E-CONVITE`, `E-CONSENTIMENTO_DIRECIONAL`, `E-PERSONALIZACAO`,
  `E-LOCALIZACAO_ATUAL`, `E-NOTIFICACAO`, `E-CREDENCIAL_WEBAUTHN` — ainda
  `a definir`, schema entra nas Fases 4 a 6.

## Autenticação e permissões — detalhamento da Fase 2 (RN-AUTH / RN-PERM)

- **RN-AUTH-006** `confirmada` — A sessão (JWT do NextAuth) carrega apenas
  identidade mínima (id da conta, `sub` do Google, papel). Permissões
  individuais (perfil/vínculos/mapa) nunca são confiadas a partir do token:
  toda rota/Server Action protegida consulta `permissoes` no banco a cada
  chamada, para que uma revogação tenha efeito imediato (RN-PERM-003).
- **RN-AUTH-007** `confirmada` — O administrador inicial nunca é promovido
  automaticamente pelo fluxo de login. Promoção só acontece pelo script
  manual `scripts/provisionar-admin.mjs`, rodado por quem tem acesso direto
  ao banco de produção, sobre uma conta que já existe (já logou ao menos uma
  vez). Ver ADR-008 em `docs/Arquitetura.md`.
- **RN-PERM-005** `confirmada` — Usuário sem uma permissão específica vê, na
  rota correspondente, um aviso claro de "aguardando liberação" (não um erro,
  não uma tela em branco), preservando a navegação para as demais seções já
  liberadas e para sair da conta.
- **RN-AUTH-008** `confirmada` (Fase 3, substitui RN-PERM-004) — Visitante sem
  sessão que acessa Mapa, Pessoas vinculadas, Meu Perfil ou Configurações vê
  um prompt de login (`RequerLogin`), nunca o conteúdo da tela (nem shell
  demonstrativo, nem dado real). Cada funcionalidade continua, além disso,
  exigindo a permissão individual correspondente (RN-PERM-001) depois do
  login — exceto para o admin na própria conta (RN-PERM-006).

## Perfil e personalização (RN-PERFIL)

- **RN-PERFIL-001** `confirmada` (Fase 3, fonte: PBI 04 do prompt mestre) —
  Campos de perfil (nome de exibição, apelido, avatar) são todos opcionais;
  salvar o formulário inteiramente vazio é um caso válido e aceito.
  Rastreabilidade: `lib/actions/perfil.ts` (`atualizarPerfil`) +
  `tests/unit/perfil.test.ts` ("deve aceitar todos os campos vazios").
- **RN-PERFIL-002** `confirmada` (Fase 3) — O email da conta Google é a
  identificação da conta, exibido como somente leitura; nunca é um campo
  editável pelo formulário de perfil. Rastreabilidade: `components/PerfilForm.tsx`.
- **RN-PERFIL-003** `confirmada` (Fase 3) — O formulário de perfil não coleta
  endereço, documento, data de nascimento ou telefone nesta fase (só entrariam
  com necessidade específica e aprovação própria, não implícitas nesta regra).
  Rastreabilidade: `lib/actions/perfil.ts`, `db/migrations/002-perfis.sql`
  (nenhum desses campos existe no schema).
- **RN-PERFIL-004** `confirmada` (revisada em 2026-12-26) — Avatar é escolhido
  entre um catálogo fixo de 15 opções (AV01–AV15), temático de papéis
  familiares: Pai, Mãe, Esposo, Esposa, Filho, Filha, Avô, Avó, Tio, Tia,
  Sobrinho, Sobrinha, Neto, Neta e Outros; qualquer outro valor é rejeitado na
  validação do servidor. Substitui o catálogo anterior de 10 ícones neutros de
  natureza (casa/árvore/estrela/etc.), a pedido do usuário. Rastreabilidade:
  `lib/perfil/avatares.ts`, `lib/actions/perfil.ts` +
  `tests/unit/perfil.test.ts` ("deve rejeitar avatarSlug fora do catálogo").
- **RN-PERFIL-006** `confirmada` (2026-12-26) — Quando a conta ainda não tem
  perfil salvo (`perfis` sem linha para `conta_id`), o campo "Nome de exibição"
  é pré-preenchido com o nome real da conta Google (`session.user.name`) em
  vez de ficar vazio. Se o perfil já existe e o campo está vazio, isso reflete
  uma escolha do usuário (ex.: limpou o campo de propósito) — o nome da conta
  Google não é reimposto. Rastreabilidade: `app/perfil/page.tsx`.
- **RN-PERFIL-005** `confirmada` (Fase 3) — `atualizarPerfil` sempre usa o
  `contaId` da sessão do servidor, nunca um valor vindo do cliente — editar o
  perfil de outra conta via chamada direta à Server Action é impossível por
  construção (RN-PERM-002). Rastreabilidade: `lib/actions/perfil.ts` +
  `tests/unit/perfil.test.ts` ("deve usar sempre o contaId da sessão").

## Histórico

- 2026-12-25 — Criação do documento na Fase 1 (Fundação publicável), com regras
  extraídas do prompt mestre fornecido pelo usuário.
- 2026-12-25 — Fase 2: E-CONTA/E-PERMISSAO/E-AUDITORIA confirmadas com schema
  real; RN-AUTH-006/007 e RN-PERM-005 adicionadas.
- 2026-12-26 — Fase 3: RN-PERM-004 revogada (login agora é exigido antes de
  qualquer conteúdo, não só antes de ações); RN-AUTH-008 e RN-PERM-006
  adicionadas; domínio RN-PERFIL (001–005) criado a partir do PBI 04 do
  prompt mestre; E-PERFIL confirmada com schema real; T-02 a T-05
  atualizadas para refletir `RequerLogin` e o formulário real de perfil.
- 2026-12-26 — Fase 3 (correção pós-revisão): Validator rejeitou a primeira
  entrega por falta de testes cobrindo RN-PERM-006 e RN-PERFIL-001/004/005;
  `tests/unit/perfil.test.ts` criado (10 casos) e rastreabilidade
  arquivo+teste adicionada a cada regra afetada.
- 2026-12-26 — Navegação lateral, header de identidade e Visão Geral:
  RN-PERFIL-004 revisada (catálogo de avatares trocado de 10 ícones de
  natureza para 15 papéis familiares); RN-PERFIL-006 adicionada (perfil usa
  nome da conta Google como padrão); RN-PERM-007 adicionada (permissões do
  admin persistidas como habilitadas, não só bypass em runtime); T-06 (Visão
  Geral) e T-05 atualizadas; E-PERFIL atualizada (avatar_slug AV01-AV15).
- 2026-12-26 — Correção pós-deploy: usuário reportou que, depois de logar, a
  home (`/`) mostrava a tela de marca/login novamente, só que agora dentro
  do novo shell (Header+Sidebar duplicando o logo) — visualmente quebrado e
  redundante com a Visão Geral recém-criada. T-01 ajustada: conta
  autenticada em `/` é redirecionada para `/visao-geral`.
