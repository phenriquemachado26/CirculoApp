# API — CírculoApp

## Autenticação

- `GET/POST /api/auth/[...nextauth]` — rotas padrão do NextAuth.js (sign-in,
  callback, sign-out, sessão). Não documentadas endpoint a endpoint aqui;
  seguem o contrato padrão do NextAuth.js v5.

## Server Actions (não são rotas HTTP próprias, mas são a "API" real desta fase)

Todas derivam o ator da sessão do servidor (nunca de um id enviado pelo
cliente) e verificam autorização por objeto a cada chamada (RN-PERM-002).

### `listarTodasContas()` — `lib/actions/permissoes.ts`

- Renomeada de `listarContasPendentes()` em 2026-12-26 (correção pós-deploy,
  RN-PERM-008): a versão antiga filtrava `WHERE p.habilitada = false`, então
  uma conta totalmente liberada "sumia" do painel admin — contradizendo a
  regra de que o admin gerencia qualquer conta, sem exceção.
- Acesso: só `papel = admin`.
- Retorna: **todas** as contas que já fizeram login ao menos uma vez, mais
  recentes primeiro, cada uma com suas permissões. A UI (`ConfiguracoesPage`)
  mostra um selo "Aguardando liberação" por conta quando alguma permissão
  ainda está desabilitada, mas não filtra mais a lista.
- Erro: `403` (como exceção tratada) se quem chama não é admin — checado no
  servidor, não só escondido na UI.

### `atualizarPermissao(contaId, funcionalidade, habilitada)` — `lib/actions/permissoes.ts`

- Acesso: só `papel = admin`.
- Efeito: atualiza `permissoes.habilitada` para a conta-alvo, grava
  `responsavel_id` = id de quem chamou, grava linha em `auditoria`.
- Validação: `funcionalidade` restrita ao enum (`perfil`, `vinculos`,
  `mapa`) — nunca aceita valor arbitrário do cliente sem checar contra o
  enum do banco.
- Revogação tem efeito imediato na próxima checagem de permissão (não há
  cache de dados a invalidar no servidor, porque nunca existiu — ver
  ADR-007). Desde 2026-12-26 (ADR-014) a action também chama
  `revalidatePath("/configuracoes", "layout")`, que não é cache de dados —
  é só o aviso para o Router Cache do **cliente** descartar a versão
  antiga da página renderizada, para o toggle refletir sem reload manual.

### `obterPerfil()` — `lib/actions/perfil.ts`

- Acesso: qualquer conta autenticada.
- Retorna: o perfil (`nome_exibicao`, `apelido`, `avatar_slug`) da **própria**
  conta (`session.user.contaId`), ou `null` se ainda não existe linha.
  Nunca aceita um `contaId` de outra conta — não há parâmetro para isso
  (RN-PERFIL-005).
- Erro: lança `"Não autenticado"` se chamado sem sessão.

### `atualizarPerfil({ nomeExibicao?, apelido?, avatarSlug? })` — `lib/actions/perfil.ts`

- Acesso: qualquer conta autenticada; sempre grava na própria conta
  (`session.user.contaId`, nunca de input do cliente — RN-PERFIL-005).
- Validação: `nomeExibicao` ≤ 100 caracteres, `apelido` ≤ 50 caracteres,
  `avatarSlug` restrito ao enum `AV01`-`AV15` (`lib/perfil/avatares.ts`).
  Todos os campos são opcionais; salvar vazio é aceito (RN-PERFIL-001).
- Retorno: `{ sucesso: true }` ou `{ sucesso: false, erros?: {...},
  erroGeral?: string }` — nunca expõe erro de SQL/driver ao cliente (detalhe
  completo só em `console.error` no servidor).
- Efeito: `INSERT ... ON DUPLICATE KEY UPDATE` idempotente em `perfis`,
  chaveado por `conta_id`.
- Sem registro em `auditoria` — a auditoria do projeto cobre mudança de
  papel/permissão, não edição de perfil (ver `lib/actions/permissoes.ts`
  para o que de fato é auditado).

### `obterEstatisticasSistema()` — `lib/actions/permissoes.ts`

- Acesso: só `papel = admin`.
- Retorna: `{ totalContas, totalContasComPendencia, totalAdmins }` — só
  contagens agregadas (`COUNT`), nunca email ou dado individual de outra
  conta. Usada pelo dashboard "Visão Geral" (T-06).

### `obterResumoConta()` — `lib/actions/dashboard.ts`

- Acesso: qualquer conta autenticada.
- Retorna: `{ email, papel, criadoEm }` da **própria** conta
  (`session.user.contaId`), nunca de outra conta. Usada pelo dashboard
  "Visão Geral" (T-06).

### `sairAction()` — `lib/actions/auth.ts`

- Acesso: qualquer conta autenticada (chamada só a partir do botão "Sair" do
  `Header`).
- Efeito: `signOut({ redirectTo: "/" })` do NextAuth. Não aceita nenhum
  parâmetro do cliente. Extraída em módulo próprio (`"use server"` no topo
  do arquivo) porque `Header` é um Client Component — uma closure
  `"use server"` inline não é permitida ali (só dentro de Server Components).
  `redirectTo` explícito desde 2026-12-26 (correção pós-deploy): sem ele, o
  NextAuth redireciona de volta para a página onde "Sair" foi clicado — bug
  visto pelo usuário (saiu de `/pessoas`, caiu na tela de "Faça login" de
  `/pessoas`, não na tela inicial).

### `enviarConvite(email)` — `lib/actions/vinculos.ts`

- Acesso: qualquer conta autenticada com a permissão `vinculos` habilitada.
- Validação: formato de email; rejeita convite para o próprio email.
- Anti-enumeração (RN-VINCULO-004/005): devolve a mesma mensagem de sucesso
  genérica quer o email corresponda a uma conta existente, quer não, e
  silenciosamente não persiste nada (sem erro visível) quando existe um
  bloqueio entre as duas contas.
- Efeito: `INSERT ... ON DUPLICATE KEY UPDATE` idempotente em `convites`
  (`tipo='convite'`, `status='pendente'`), chaveado por
  `(solicitante_conta_id, destinatario_email)`.

### `listarConvitesRecebidos()` / `listarConvitesEnviados()` — `lib/actions/vinculos.ts`

- Acesso: qualquer conta autenticada com permissão `vinculos`; retorna `[]`
  sem lançar quando a permissão não está habilitada.
- Retorna apenas convites onde a própria conta é o destinatário (recebidos)
  ou o solicitante (enviados) — nunca convites de terceiros (RN-VINCULO-002).

### `responderConvite(conviteId, aceitar)` — `lib/actions/vinculos.ts`

- Acesso: só o destinatário do convite (`destinatario_conta_id =
  session.user.contaId`, verificado na própria query) pode responder.
- Efeito ao aceitar: cria `vinculos(sharer=quem respondeu,
  observer=solicitante)` e, se ainda não existir vínculo ativo na direção
  inversa, cria automaticamente uma `solicitacao_reciproca` para o
  solicitante original (RN-VINCULO-005).
- Efeito ao recusar: só atualiza `status='recusado'`, nenhum vínculo criado.
- Bloqueio: se existe `bloqueio` entre as partes, recusa silenciosamente
  (mesma mensagem genérica de "convite não encontrado").

### `solicitarNovamente(conviteId)` — `lib/actions/vinculos.ts`

- Acesso: só o solicitante original do convite pode reenviá-lo.
- Efeito: `UPDATE` idempotente para `status='pendente'` — cobre tanto o
  convite manual quanto a solicitação recíproca automática (mesma função,
  diferenciadas só pelo `tipo`).

### `listarVinculos()` — `lib/actions/vinculos.ts`

- Acesso: qualquer conta autenticada com permissão `vinculos`.
- Retorna `{ vejo, meVeem }` — só vínculos ativos onde a própria conta é uma
  das partes (RN-VINCULO-001/002); nunca vínculos entre terceiros.

### `revogarVinculo(vinculoId)` — `lib/actions/vinculos.ts`

- Acesso: só quem compartilha (`sharer_conta_id = session.user.contaId`,
  verificado na própria query) pode revogar (RN-VINCULO-007, RN-MAPA-001).
- Efeito: `ativo=false` (histórico preservado, nunca `DELETE`).

### `bloquearConta(contaId)` / `desbloquear(bloqueioId)` / `listarBloqueados()` — `lib/actions/vinculos.ts`

- Acesso: qualquer conta autenticada com permissão `vinculos`.
- `bloquearConta`: exige relação prévia (convite ou vínculo) entre as
  contas; rejeita bloquear a própria conta; desativa vínculos nos dois
  sentidos e recusa convites pendentes entre as duas contas (RN-VINCULO-006).
- `desbloquear`: só remove um bloqueio criado pela própria conta
  (`bloqueador_conta_id = session.user.contaId`, verificado na query).
- `listarBloqueados`: só contas bloqueadas pela própria conta.
- Desde 2026-12-26 (ADR-014, correção pós-deploy): `enviarConvite`,
  `responderConvite`, `solicitarNovamente`, `revogarVinculo`,
  `bloquearConta` e `desbloquear` chamam
  `revalidatePath("/pessoas", "layout")` ao final de toda mutação
  bem-sucedida. Não é cache de dados — é o aviso para o Router Cache do
  **cliente** descartar a versão antiga de `/pessoas` e do badge de convites
  pendentes no menu, para os botões (Aceitar/Recusar/Bloquear/Desbloquear)
  refletirem o resultado sem precisar de reload manual (sintoma reportado
  pelo usuário: "clico e não acontece nada, mas ao atualizar a página, a
  ação foi sucesso").

### `contarConvitesPendentes()` — `lib/actions/vinculos.ts`

- Acesso: qualquer conta autenticada; retorna `0` sem sessão, sem consultar
  o banco.
- Retorna: contagem de convites pendentes destinados à própria conta — usada
  pelo badge da Sidebar e pelo card "Pessoas Vinculadas" da Visão Geral.
  Notificação só in-app nesta fase, sem email/push.

### `atualizarMinhaLocalizacao(latitude, longitude, precisao?)` — `lib/actions/localizacao.ts`

- Acesso: qualquer conta autenticada com a permissão `mapa` habilitada.
- Efeito: `INSERT ... ON DUPLICATE KEY UPDATE` idempotente em
  `localizacoes`, chaveado por `conta_id` (uma linha por conta) — sempre a
  própria conta da sessão, nunca um `contaId` do cliente (RN-PERM-002).
- Validação: `latitude` em `[-90, 90]`, `longitude` em `[-180, 180]` —
  rejeitado sem tocar no banco se fora do intervalo.
- Chama `revalidatePath("/mapa", "layout")` ao final (mesmo padrão de
  ADR-014).

### `pararCompartilhamento()` — `lib/actions/localizacao.ts`

- Acesso: qualquer conta autenticada.
- Efeito: `DELETE FROM localizacoes WHERE conta_id = ?` — apaga a posição
  salva, não só marca como inativa (RN-MAPA-004, decisão confirmada com o
  usuário). Quem observava deixa de ver qualquer marcador no próximo
  polling.

### `minhaLocalizacaoAtual()` — `lib/actions/localizacao.ts`

- Acesso: qualquer conta autenticada.
- Retorna: se a própria conta está compartilhando agora (existe linha em
  `localizacoes`) e, se sim, a posição e o horário da última atualização —
  usado pela tela para saber o estado real ao carregar, sem assumir
  "desligado" por padrão.

### `listarLocalizacoesVisiveis()` — `lib/actions/localizacao.ts`

- Acesso: qualquer conta autenticada com a permissão `mapa`; retorna `[]`
  sem lançar quando a permissão não está habilitada.
- **Autorização por objeto** (RN-MAPA-005): nunca uma consulta geral de
  posições — sempre `JOIN vinculos v ON v.sharer_conta_id = l.conta_id
  WHERE v.observer_conta_id = ? AND v.ativo = true`. Só retorna a posição
  de quem tem, agora, um vínculo ativo em que a conta autenticada é
  `observer`. Revogar o vínculo (`revogarVinculo`, Fase 4) já basta para
  que aquele observer específico pare de ver a posição.

## Autorização por objeto

Nenhum endpoint genérico enumera contas, vínculos ou localizações para quem
não é admin (e, mesmo para admin, nunca para dados de vínculo/localização de
terceiros — RN-PERM-008, RN-PRIV-002). Toda leitura de uma conta específica
verifica que quem pergunta é a própria conta, um admin agindo dentro do
escopo de `permissoes`, ou — no caso de `localizacoes` — tem um vínculo
ativo como `observer` daquela conta como `sharer` (RN-MAPA-005).

## Erros

Mensagens de erro nunca expõem stack trace, SQL ou detalhe interno — erro
genérico para o cliente, detalhe completo só em log de servidor (sem dado
sensível nesse log).

## Histórico

- 2026-12-25 — Criação do documento na Fase 2 (gatilho: primeira rota/Server
  Action reais do projeto).
- 2026-12-26 — Fase 3: novas Server Actions `obterPerfil`/`atualizarPerfil`
  (`lib/actions/perfil.ts`).
- 2026-12-26 — Navegação lateral e Visão Geral: novas Server Actions
  `obterEstatisticasSistema` (`lib/actions/permissoes.ts`), `obterResumoConta`
  (`lib/actions/dashboard.ts`) e `sairAction` (`lib/actions/auth.ts`);
  `atualizarPerfil` passa a validar `avatarSlug` contra o novo catálogo de 15
  opções (`AV01`-`AV15`).
- 2026-12-26 — Fase 4: novo módulo `lib/actions/vinculos.ts` com
  `enviarConvite`, `listarConvitesRecebidos`, `listarConvitesEnviados`,
  `responderConvite`, `solicitarNovamente`, `listarVinculos`,
  `revogarVinculo`, `bloquearConta`, `desbloquear`, `listarBloqueados` e
  `contarConvitesPendentes`.
- 2026-12-26 — Correções pós-deploy a partir de bugs reportados pelo usuário
  em produção: `listarContasPendentes` renomeada para `listarTodasContas`
  (agora retorna todas as contas, não só as pendentes — RN-PERM-008);
  `sairAction` passa a usar `signOut({ redirectTo: "/" })`; `atualizarPermissao`
  e as mutações de `lib/actions/vinculos.ts` passam a chamar
  `revalidatePath(..., "layout")` ao final de cada mutação bem-sucedida
  (ADR-014).
- 2026-12-26 — Fase 5: novo módulo `lib/actions/localizacao.ts` com
  `atualizarMinhaLocalizacao`, `pararCompartilhamento`,
  `minhaLocalizacaoAtual` e `listarLocalizacoesVisiveis` (autorização por
  objeto via vínculo ativo, RN-MAPA-005).
# API móvel — Expo

As rotas abaixo são consumidas pelo app Android em `mobile/`. Exceto pelo login,
requerem `Authorization: Bearer <token>`; a sessão é assinada no backend, expira
em 30 dias e usa `AUTH_SECRET`. As rotas aplicam as mesmas permissões e regras
de vínculo/bloqueio da aplicação web.

| Método e rota | Uso |
| --- | --- |
| `POST /api/mobile/auth` | Recebe `{ "idToken": "..." }`, valida a identidade Google e retorna `{ token, contaId, papel }`. |
| `GET /api/mobile/perfil` | Lê o perfil da conta autenticada. |
| `PUT /api/mobile/perfil` | Atualiza `nomeExibicao`, `apelido` e/ou `avatarSlug`. |
| `GET /api/mobile/pessoas` | Retorna `vejo`, `meVeem`, convites `recebidos` e `enviados`. |
| `POST /api/mobile/pessoas` | Ações `convidar`, `responder` (aceitar/recusar) e `revogar`. |
| `GET /api/mobile/localizacao` | Retorna a posição própria e posições visíveis por vínculo ativo. |
| `PUT /api/mobile/localizacao` | Grava `{ latitude, longitude, precisao? }` da conta autenticada. |
| `DELETE /api/mobile/localizacao` | Remove a própria posição compartilhada. |

Os erros retornam JSON `{ "erro": "..." }` com status HTTP 400, 401 ou 403.
O app faz polling da lista de posições a cada 30 segundos. O envio da posição
própria ocorre em primeiro plano e por tarefa nativa Android em segundo plano.

