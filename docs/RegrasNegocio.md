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
- **RN-PERM-008** `confirmada` (2026-12-26, confirmação explícita do usuário
  durante a Fase 4) — Administrador gerencia acesso (habilitar/desabilitar a
  permissão "vínculos"/"mapa"/"perfil") de **qualquer conta, sem exceção**
  (`atualizarPermissao`, já existente desde a Fase 2). Isso é estritamente
  diferente de ter acesso ao vínculo em si: habilitar a permissão "vínculos"
  de uma conta só permite que ELA use a tela de Pessoas para convidar/
  aceitar — nunca cria, por si só, nenhum vínculo nem concede ao admin (ou a
  qualquer terceiro) visibilidade sobre a localização de ninguém. Ver
  localização só é possível através de um vínculo direcional real, criado
  pelo fluxo de convite/aceite entre as duas partes envolvidas
  (RN-VINCULO-001/005); administrador não pode criar, aceitar ou autorizar
  vínculo em nome de outra conta (RN-PRIV-002). Formaliza, com as palavras do
  usuário, a distinção que RN-PERM-006/RN-PRIV-002 já implicavam.
  Rastreabilidade: `lib/actions/permissoes.ts` (`atualizarPermissao` —
  gerencia só a tabela `permissoes`), `lib/actions/vinculos.ts` (nenhuma
  função aceita bypass de papel admin para criar vínculo em nome de
  terceiro).
  **Correção (2026-12-26, mesmo dia):** a tela de Configurações só listava
  contas com alguma permissão ainda desligada (`listarContasPendentes`) —
  uma conta já totalmente aprovada "sumia" da lista, contradizendo "sem
  exceção" na prática. Renomeada/corrigida para `listarTodasContas`, que
  lista **todas** as contas que já logaram pelo menos uma vez, destacando
  com um selo "Aguardando liberação" só as que têm alguma permissão
  pendente — sem nunca esconder as demais. Rastreabilidade:
  `lib/actions/permissoes.ts` (`listarTodasContas`),
  `tests/unit/permissoes-acao.test.ts`.
- **RN-PERM-009** `confirmada` (2026-12-26, pedido explícito do usuário) — O
  menu lateral (Sidebar) não exibe um item de navegação para uma
  funcionalidade (Mapa, Pessoas, Perfil) que a conta autenticada não tem
  habilitada, nem o item "Configurações" para quem não é admin. "Visão
  Geral" é sempre exibida (não é uma das três permissões individuais —
  RN-PERM-001). Isso é só uma conveniência de navegação: acessar a URL
  direta de uma funcionalidade sem permissão continua mostrando o aviso de
  "aguardando liberação" normalmente (RN-PERM-005) — esconder do menu não
  substitui a checagem de autorização no servidor (RN-PERM-002), só evita
  oferecer um link que levaria a esse aviso. Rastreabilidade:
  `components/Sidebar.tsx`, `app/layout.tsx` (busca `listarPermissoes` da
  conta), `tests/unit/sidebar.test.tsx`.

- **RN-PERM-010** `confirmada` (2026-12-26, pedido explícito do usuário) — A
  tela de Configurações ganha um campo de busca por email e passa a exibir
  o grid de permissões de cada conta só quando a própria conta está
  expandida (clique no email expande; expandir uma recolhe automaticamente
  a que estava aberta) — melhoria de usabilidade para quando o número de
  contas crescer, sem mudar nenhuma regra de autorização (RN-PERM-002/008
  inalteradas: o filtro é só visual, no cliente, sobre dados já
  autorizados a chegar ali). **Pedido relacionado, não implementado**:
  alterar o papel (usuario ↔ admin) de uma conta diretamente pela
  interface — o usuário, ao ser perguntado, optou por manter RN-AUTH-007
  como está (promoção só via `scripts/provisionar-admin.mjs`); registrado
  aqui para não ser reproposto sem necessidade. Rastreabilidade:
  `components/configuracoes/ListaContasPermissoes.tsx`,
  `tests/unit/lista-contas-permissoes.test.tsx`.

## Vínculos e consentimento (RN-VINCULO)

- **RN-VINCULO-001** `confirmada` — Vínculos são direcionais: B aceitar
  compartilhar com A nunca implica que A autorizou B a vê-lo (reciprocidade exige
  consentimento separado de A).
- **RN-VINCULO-002** `confirmada` — Vínculos não são transitivos nem visíveis a
  terceiros: se B vincula C, A não vê C, não é notificado sobre C e não pode
  inferir o vínculo B-C por nenhuma via (mapa, convites, notificações, API).
- **RN-VINCULO-003** `confirmada` — Apelido e avatar que A atribui a B são
  personalização privada de A; nunca revelados ou alterados por B ou C.
- **RN-VINCULO-004** `confirmada` (reforçada em 2026-12-26, Fase 4, pós-revisão
  do Security Specialist) — Convite duplicado, para si mesmo, expirado ou
  destinado a outra identidade é rejeitado ou tratado idempotentemente, sem
  vazar dados (ex.: não revelar se um email já possui conta). A garantia
  cobre explicitamente três canais, não só a mensagem: `enviarConvite` devolve
  sempre a mesma mensagem de sucesso ("Convite enviado.") e executa o mesmo
  número de operações de banco, exista ou não conta para o email, e exista ou
  não vínculo prévio ativo entre as contas — nenhum desses estados é
  observável pela resposta. Rastreabilidade: `lib/actions/vinculos.ts`
  (`enviarConvite`), `tests/unit/vinculos.test.ts` ("devolve a mesma mensagem
  e o mesmo número de operações de banco...").
- **RN-VINCULO-005** `confirmada` (Fase 4, 2026-12-26) — Convite por email
  funciona mesmo antes de a conta existir: o convite fica pendente associado
  ao email; quando uma conta loga com esse email (agora ou depois), o convite
  passa a aparecer para ela em "Pessoas". A pessoa convidada aceita ou
  recusa. Aceitar cria o vínculo direcional (quem convidou passa a ver a
  localização de quem aceitou) e dispara automaticamente uma "solicitação
  recíproca" perguntando à pessoa que convidou se ela também quer
  compartilhar sua localização com quem aceitou — se aceitar, o vínculo vira
  mútuo; se recusar ou não responder, a pessoa que aceitou primeiro pode
  clicar em "solicitar novamente" para repetir o pedido recíproco. Recusar o
  convite original não cria vínculo nenhum; quem convidou pode solicitar
  novamente. Sem envio de código e sem expiração de convite nesta fase. Não
  há notificação por email/push nesta fase — apenas indicador dentro do
  próprio app (contagem de pendências na navegação). Rastreabilidade:
  `lib/actions/vinculos.ts` (`enviarConvite`, `responderConvite`,
  `solicitarNovamente`), `lib/auth/contas.ts` (`resolverConvitesPendentes`),
  `tests/unit/vinculos.test.ts`.
- **RN-VINCULO-006** `confirmada` (Fase 4, 2026-12-26) — Qualquer uma das
  partes pode bloquear a outra. Bloquear desativa imediatamente qualquer
  vínculo existente nos dois sentidos e marca como recusado qualquer convite
  pendente entre as duas contas; impede novos convites/solicitações entre
  elas enquanto o bloqueio existir — tudo isso silenciosamente, sem revelar a
  quem está do outro lado que foi bloqueado (mesma lógica anti-enumeração da
  RN-VINCULO-004, estendida ao bloqueio). Desbloquear (também disponível,
  decisão `⚠ inferida` — não foi pedido explicitamente, incluído por simetria
  de segurança/reversibilidade) apenas remove a restrição; não recria
  vínculos ou convites anteriores automaticamente. Rastreabilidade:
  `lib/actions/vinculos.ts` (`bloquearConta`, `desbloquear`,
  `existeBloqueioEntre`), `tests/unit/vinculos.test.ts`.
- **RN-VINCULO-007** `confirmada` (Fase 4, 2026-12-26) — Quem compartilha a
  localização (`sharer`) pode revogar o vínculo a qualquer momento,
  interrompendo o compartilhamento apenas naquela direção (RN-MAPA-001); quem
  observa (`observer`) não pode revogar em nome do outro, só deixar de ver
  (o vínculo correspondente à própria direção, se existir, permanece sob
  controle de quem compartilha nela). Rastreabilidade: `lib/actions/vinculos.ts`
  (`revogarVinculo`).

## Mapa e localização (RN-MAPA)

- **RN-MAPA-001** `confirmada` — Localização é compartilhamento voluntário,
  iniciado e interrompido explicitamente pelo titular; revogação remove o
  marcador e interrompe a transmissão imediatamente, sem cache persistente no
  observador.
- **RN-MAPA-002** `confirmada` — MVP mostra apenas a última posição conhecida —
  sem histórico de trajetos, geofencing, alertas de deslocamento ou exportação.
- **RN-MAPA-003** `confirmada` — Permissão do sistema operacional é necessária
  mas não substitui o consentimento do titular dentro do app.
- **RN-MAPA-004** `confirmada` (Fase 5, 2026-12-26, confirmação explícita do
  usuário via `AskUserQuestion`) — Ao pausar/desativar o compartilhamento da
  própria localização, a posição salva é **apagada** do banco (não só
  marcada como inativa) — quem observava deixa de ver qualquer marcador
  imediatamente, e nenhuma coordenada antiga permanece armazenada. Retomar o
  compartilhamento depois exige uma nova captura do navegador, não restaura
  a posição anterior. Rastreabilidade: `lib/actions/localizacao.ts`
  (`pararCompartilhamento`), `tests/unit/localizacao.test.ts`.
- **RN-MAPA-005** `confirmada` (Fase 5, 2026-12-26) — Autorização por objeto:
  quem observa só vê a posição de uma conta que tem, no momento da consulta,
  um vínculo ativo em que ela é `observer` daquela conta como `sharer`
  (reaproveita `vinculos.ativo`, mesma relação da Fase 4 — RN-VINCULO-001/
  002). Nunca existe uma consulta "todas as posições do sistema"; revogar o
  vínculo (`revogarVinculo`, já existente) interrompe a visibilidade daquele
  observer específico, sem precisar de nenhuma ação adicional em
  `localizacoes`. Rastreabilidade: `lib/actions/localizacao.ts`
  (`listarLocalizacoesVisiveis`).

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
- **T-02 — Mapa (Fase 5, funcional)** `confirmada` — Sem sessão: `RequerLogin`
  (RN-AUTH-008). Com sessão e sem permissão: aviso de aguardando liberação
  (RN-PERM-005). Com permissão: tela real — painel "Minha localização" (liga/
  desliga o próprio compartilhamento, captura pelo navegador enquanto a
  página estiver aberta, RN-PRIV-001) e um mapa (Leaflet/OpenStreetMap) com a
  última posição conhecida de cada pessoa com vínculo ativo em que a conta é
  `observer` (RN-MAPA-005), atualizado por polling periódico no cliente.
  Pausar apaga a posição salva (RN-MAPA-004). Ver RN-MAPA-001 a 005.
  Rastreabilidade: `app/mapa/page.tsx`, `lib/actions/localizacao.ts`,
  `components/mapa/`.
- **T-03 — Pessoas vinculadas (Fase 4, funcional)** `confirmada` — Sem sessão:
  `RequerLogin`. Com sessão e sem permissão: aviso de aguardando liberação.
  Com permissão: tela real com formulário de convite por email
  (`ConviteForm`), lista de convites recebidos (aceitar/recusar), convites
  enviados (status + solicitar novamente), "quem me vê" (com opção de
  revogar), "quem eu vejo" e contas bloqueadas (com opção de desbloquear).
  Ver RN-VINCULO-005/006/007. Rastreabilidade: `app/pessoas/page.tsx`,
  `lib/actions/vinculos.ts`.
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
  ícone/logo "CírculoApp" do cabeçalho sempre aponta. Desde a Fase 4, mostra
  também um card "Pessoas Vinculadas" com convites pendentes, quem me vê e
  quem eu vejo (contagens da própria conta, com link para T-03).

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
- **E-CONVITE** `confirmada` (Fase 4) — `convites(id, solicitante_conta_id
  FK→contas.id, destinatario_email, destinatario_conta_id FK→contas.id NULL,
  tipo enum[convite,solicitacao_reciproca], status
  enum[pendente,aceito,recusado], criado_em, atualizado_em)`. Chave única
  `(solicitante_conta_id, destinatario_email)` — "solicitar novamente" é um
  UPDATE idempotente para `pendente`, nunca uma linha duplicada. `tipo`
  diferencia o convite manual da solicitação recíproca automática
  (RN-VINCULO-005); ambos reaproveitam a mesma tabela e as mesmas regras de
  idempotência. Ver `db/migrations/003-vinculos.sql`.
- **E-VINCULO** `confirmada` (Fase 4) — `vinculos(id, sharer_conta_id
  FK→contas.id, observer_conta_id FK→contas.id, ativo, criado_em,
  atualizado_em)`. Direcional: `sharer` compartilha, `observer` vê. Chave
  única `(sharer_conta_id, observer_conta_id)`; `ativo=false` preserva
  histórico em vez de apagar a linha ao revogar (RN-VINCULO-007,
  RN-MAPA-001). Ver `db/migrations/003-vinculos.sql`.
- **E-BLOQUEIO** `confirmada` (Fase 4) — `bloqueios(id, bloqueador_conta_id
  FK→contas.id, bloqueado_conta_id FK→contas.id, criado_em)`. Chave única
  `(bloqueador_conta_id, bloqueado_conta_id)` (RN-VINCULO-006). Ver
  `db/migrations/003-vinculos.sql`.
- `E-CONSENTIMENTO_DIRECIONAL`, `E-PERSONALIZACAO` — cobertas por E-VINCULO
  (o próprio booleano direcional já expressa o consentimento; apelido/avatar
  por vínculo, RN-VINCULO-003, segue fora de escopo nesta entrega — pessoas
  são exibidas pelo próprio `perfis.nome_exibicao`/`apelido`/email, não por
  um apelido atribuído por quem observa).
- **E-LOCALIZACAO_ATUAL** `confirmada` (Fase 5) —
  `localizacoes(conta_id PK/FK→contas.id, latitude, longitude, precisao
  NULL, atualizado_em)`. Uma linha por conta **atualmente** compartilhando;
  ausência de linha = não está compartilhando (RN-MAPA-001/004) — nunca
  histórico, só a última posição (RN-MAPA-002). Ver
  `db/migrations/004-localizacao.sql`.
- `E-NOTIFICACAO`, `E-CREDENCIAL_WEBAUTHN` — ainda
  `a definir`, schema entra na Fase 6. Notificação in-app de convite
  pendente (contagem) já existe (RN-VINCULO-005), mas é derivada de
  `convites`/`contarConvitesPendentes`, sem entidade própria — email/push
  ficam para quando `E-NOTIFICACAO` for definida.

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
- 2026-12-26 — Fase 4 (Vínculos): RN-VINCULO-005/006/007 adicionadas (convite
  por email antes de a conta existir, reciprocidade automática, bloqueio com
  anti-enumeração, revogação pelo sharer); RN-PERM-008 adicionada (confirmação
  explícita do usuário: admin gerencia a permissão de qualquer conta sem
  exceção, mas isso nunca cria vínculo nem concede visibilidade de
  localização — só o fluxo de convite/aceite faz isso); E-CONVITE/E-VINCULO/
  E-BLOQUEIO confirmadas com schema real; T-03 atualizada de shell para tela
  funcional; T-06 ganhou card "Pessoas Vinculadas". Apelido/avatar por
  vínculo (RN-VINCULO-003) e expiração de convite seguem fora de escopo desta
  entrega.
- 2026-12-26 — Fase 4 (correção pós-revisão de segurança): Security
  Specialist apontou que `enviarConvite` vazava, por mensagem diferente
  ("Vocês já têm esse vínculo.") e por número de consultas diferente, se o
  email de destino já tinha conta e/ou vínculo ativo — violação pontual de
  RN-VINCULO-004. Corrigido: mensagem de sucesso sempre "Convite enviado.",
  mesmo número de consultas em todos os ramos (sentinela neutra quando a
  conta de destino não existe). RN-VINCULO-004 atualizada para registrar a
  garantia explicitamente; `tests/unit/vinculos.test.ts` ganhou teste de
  regressão comparando mensagem e contagem de chamadas entre os três
  cenários (sem conta, com conta sem vínculo, com conta e vínculo ativo).
- 2026-12-26 — RN-PERM-010 adicionada: busca por email + accordion (uma
  conta expandida por vez) na tela de Configurações. Pedido relacionado de
  alterar papel (usuario/admin) pela interface foi recusado pelo usuário ao
  ser perguntado — RN-AUTH-007 permanece inalterada (promoção só via
  script manual).
- 2026-12-26 — Fase 5 (Mapa): RN-MAPA-004/005 adicionadas (pausar apaga a
  posição salva; autorização por objeto via vínculo ativo); E-LOCALIZACAO_ATUAL
  confirmada com schema real; T-02 atualizada de shell para tela funcional
  (Leaflet/OpenStreetMap + polling). Decisões de arquitetura (provedor de
  mapa, mecanismo de atualização, escopo só web) confirmadas via
  `AskUserQuestion` antes de implementar — ver ADR-016 em
  `docs/Arquitetura.md`.
# Compatibilidade do cliente nativo

O app Android aplica as regras de localização e vínculos direcionais existentes
(RN-MAPA e regras de convites): só publica posição após escolha explícita, só
mostra posições de vínculos ativos e permite parar compartilhamento, removendo
a posição atual. O canal móvel reaproveita a autorização por funcionalidade.

