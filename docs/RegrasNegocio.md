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
- **RN-PERM-004** `confirmada` — Usuário sem permissões navega apenas por telas
  demonstrativas: sem dados pessoais, sem chamadas protegidas, sem ações
  funcionais. **Esta é a regra central da Fase 1**: todas as telas de
  Mapa/Pessoas/Perfil/Configurações nascem como shells demonstrativos.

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

- **T-01 — Página inicial (Fase 1)** `confirmada` — Visitante em desktop/mobile
  vê página responsiva, identificação do produto e entrada "Entrar com Google"
  sinalizada como indisponível nesta fase (login real só na Fase 2). Rota
  inexistente mostra erro amigável com retorno à home. Não simular autenticação
  real.
- **T-02 — Mapa (shell, Fase 1)** `confirmada` — Tela demonstrativa, sem mapa
  real, sem dados de localização, sem chamadas protegidas.
- **T-03 — Pessoas vinculadas (shell, Fase 1)** `confirmada` — Tela demonstrativa,
  sem lista real de vínculos, sem formulário funcional de convite.
- **T-04 — Meu perfil (shell, Fase 1)** `confirmada` — Tela demonstrativa, sem
  formulário funcional de edição.
- **T-05 — Configurações (shell, Fase 1, só visível a administrador)**
  `confirmada` — Tela demonstrativa, sem painel funcional de permissões.

## Entidades (E-NOME)

- **E-CONTA** `confirmada` (Fase 2) — `contas(id, google_sub ÚNICO, email,
  email_verificado, papel enum[usuario,admin], estado, criado_em,
  atualizado_em)`. Ver `db/migrations/001-contas-permissoes-auditoria.sql` e
  `docs/Auth.md`.
- **E-PERMISSAO** `confirmada` (Fase 2) — `permissoes(conta_id, funcionalidade
  enum[perfil,vinculos,mapa], habilitada, responsavel_id, atualizado_em)`.
- **E-AUDITORIA** `confirmada` (Fase 2) — `auditoria(id, ator_id, acao,
  alvo_id, data, resultado)` — nunca grava token ou coordenada.
- **E-PERFIL**, `E-CONVITE`, `E-CONSENTIMENTO_DIRECIONAL`, `E-PERSONALIZACAO`,
  `E-LOCALIZACAO_ATUAL`, `E-NOTIFICACAO`, `E-CREDENCIAL_WEBAUTHN` — ainda
  `a definir`, schema entra nas Fases 3 a 6.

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

## Histórico

- 2026-12-25 — Criação do documento na Fase 1 (Fundação publicável), com regras
  extraídas do prompt mestre fornecido pelo usuário.
- 2026-12-25 — Fase 2: E-CONTA/E-PERMISSAO/E-AUDITORIA confirmadas com schema
  real; RN-AUTH-006/007 e RN-PERM-005 adicionadas.
