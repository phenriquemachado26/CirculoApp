# Autenticação e Autorização — CírculoApp

## Fluxo de login

- Provedor único: Google OAuth 2.0 / OpenID Connect via NextAuth.js.
- Identidade estável: `sub` do Google (nunca o email isolado) — armazenado em
  `contas.google_sub`, com constraint `UNIQUE`.
- Email deve vir verificado pelo Google (`email_verified: true`) para que a
  conta seja criada; caso contrário, rejeitar sem criar nada (RN-AUTH-004).
- Primeiro login: cria `contas` idempotente (conflito em `google_sub` não
  duplica), papel `usuario`, e insere as três linhas de `permissoes`
  (perfil/vínculos/mapa) com `habilitada = false`.
- Login seguinte: apenas autentica — nunca sobrescreve `papel` nem
  `permissoes` de uma conta existente (RN-AUTH-003).
- O provedor Google é configurado com `authorization: { params: { prompt:
  "select_account" } }` (`auth.config.ts`, 2026-12-26) — sem isso, o Google
  reaproveita a sessão já aberta no navegador e loga direto na última conta
  usada, sem oferecer o seletor de contas. Importante neste projeto porque é
  comum uma mesma pessoa ter mais de uma conta Google para testar os dois
  lados de um vínculo (RN-VINCULO-005).

## Sessão

- Estratégia `jwt` do NextAuth. O token contém só `contaId`, `googleSub` e
  `papel`. **Nunca** contém as permissões individuais (ver ADR-007 em
  `docs/Arquitetura.md`).
- Toda rota/Server Action que precisa de uma permissão específica
  (perfil/vínculos/mapa) consulta `permissoes` no banco a cada chamada —
  nunca confia em cache de cliente nem no conteúdo do token para essa
  decisão (RN-PERM-002).
- `AUTH_SECRET` é obrigatório mesmo em desenvolvimento (NextAuth lança erro
  sem ele) — gerar com `npx auth secret` ou equivalente, nunca reusar entre
  ambientes.

## Papéis e permissões

| Papel | Acesso |
| --- | --- |
| `usuario` | Perfil, Pessoas vinculadas e Mapa — cada um individualmente habilitável por um administrador. Sem acesso a Configurações. |
| `admin` | Configurações (gestão de permissões de outras contas) + as três permissões (perfil/vínculos/mapa) liberadas automaticamente **só na própria conta** (RN-PERM-006, Fase 3). Sem acesso automático à localização ou aos vínculos de qualquer outra conta — isso continua exigindo consentimento, igual a qualquer outra conta. |

Conta sem uma permissão específica (e sem ser admin na própria conta) vê, na
rota correspondente, um aviso de "aguardando liberação" (RN-PERM-005) —
nunca um erro genérico, nunca dado real. Visitante sem sessão nenhuma vê um
prompt de login (`RequerLogin`, RN-AUTH-008), antes mesmo de chegar a essa
checagem.

### Bypass de permissão do admin (RN-PERM-006, Fase 3)

`verificarPermissao(contaId, funcionalidade, papel)` recebe o papel da
sessão como terceiro parâmetro opcional; quando `papel === "admin"`, retorna
`true` imediatamente, sem consultar `permissoes` no banco. Isso é só uma
conveniência de onboarding para o próprio admin (não precisa que outro admin
habilite suas permissões) — **não** afeta a leitura de dados de outras
contas, que continua passando por vínculo e consentimento normais
(RN-VINCULO-001/002, RN-PRIV-002, inalteradas).

### Permissões do admin persistidas no banco (RN-PERM-007, 2026-12-26)

O bypass acima é só em runtime — até esta mudança, as linhas de `permissoes`
de uma conta admin podiam continuar `habilitada = false` no banco, mesmo que
`verificarPermissao` sempre retornasse `true` para ela. Isso fazia o painel
de Configurações e o dashboard Visão Geral (T-06) mostrarem um estado
inconsistente (ex.: a própria conta do admin aparecendo como "pendente").

Correção: `lib/auth/contas.ts` ganhou `garantirPermissoesAdmin(contaId)` — um
`INSERT ... ON DUPLICATE KEY UPDATE habilitada = true` idempotente para as
três funcionalidades, chamado automaticamente dentro de `obterOuCriarConta`
sempre que a conta encontrada já tem `papel === "admin"` (ou seja, a cada
login de um admin existente — autocurativo, sem precisar de migração manual
de dados). A mesma lógica foi replicada em `scripts/provisionar-admin.mjs`,
rodando no momento da promoção, para efeito imediato sem esperar o próximo
login. Nunca define `papel`, nunca afeta outra conta além da que já é admin.
Rastreabilidade: `tests/unit/contas.test.ts`.

### Logout (a partir de 2026-12-26)

Antes, o único botão "Sair" existia em `app/page.tsx` — um usuário autenticado
em qualquer outra tela não tinha como sair sem voltar para `/`. Agora o
`Header` (presente em toda tela autenticada, ver `docs/Frontend.md`) tem um
botão "Sair" sempre visível, usando a Server Action `sairAction`
(`lib/actions/auth.ts`, `"use server"` no topo do arquivo) — extraída em
módulo próprio porque `Header` é Client Component e não pode declarar uma
closure `"use server"` inline no próprio corpo.

**Correção (2026-12-26, mesmo dia)**: `sairAction` chamava `signOut()` sem
`redirectTo` — o NextAuth, nesse caso, volta para a URL de onde o logout foi
disparado. Saindo de dentro de `/pessoas`, por exemplo, o usuário via de
novo `/pessoas`, só que agora como prompt de login (RN-AUTH-008), em vez da
tela principal de login (T-01) — confuso, parecia que o logout tinha "ido
parar no lugar errado". Corrigido com `signOut({ redirectTo: "/" })`: sair
sempre leva para a tela de login principal, não importa de qual tela o
botão foi clicado.

## Administrador inicial

**Nunca automático.** O primeiro visitante nunca vira admin sozinho
(RN-AUTH-005, RN-AUTH-007). Procedimento:

1. A pessoa faz login normalmente pelo menos uma vez (vira `usuario` comum).
2. Quem tem acesso direto ao banco de produção roda, manualmente:
   `node scripts/provisionar-admin.mjs --email=<email-da-conta>`.
3. O script localiza a conta por email, promove `papel` para `admin` e grava
   uma linha em `auditoria` (ator = "sistema/script", ação =
   `provisionar_admin`, alvo = conta promovida).
4. O script recusa rodar se a conta não existir ainda (não cria conta nova) e
   recusa promover mais de uma vez a mesma conta sem confirmação explícita no
   próprio comando.

**Resolvido (2026-12-26)**: `phenriquemachado26@gmail.com` é o primeiro
admin definido pelo usuário. Primeiro login real em produção confirmado,
sessão já mostra `papel: admin`.

## Auditoria

Toda mudança de `papel` ou `permissoes` grava uma linha em `auditoria`: ator,
ação, conta-alvo, data, resultado. Nunca grava token, senha ou coordenada.

## Variáveis de ambiente necessárias

Ver `.env.example` e `docs/Infraestrutura.md` para a lista completa
(`AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_URL`,
`MYSQL_*`). Nenhum valor real neste repositório.

## `trustHost` (obrigatório em produção na Hostinger)

`auth.config.ts` define `trustHost: true`. Hostinger (Phusion Passenger) não
está na lista de hosts que o NextAuth confia automaticamente (Vercel/Netlify/
Cloudflare Pages estão; hospedagem genérica não) — sem isso, o login falha em
produção com erro `UntrustedHost`. Mesmo ajuste já usado em "Meu Amigo José",
mesma hospedagem. Bug encontrado e corrigido em 2026-12-26 (o arquivo não
tinha essa opção até então).

## Configurar as credenciais no Google Cloud Console

Passo a passo para gerar `AUTH_GOOGLE_ID`/`AUTH_GOOGLE_SECRET`. Só o usuário
pode fazer esta parte (requer conta Google e acesso ao domínio/painel
Hostinger).

### 1. Criar o projeto

1. Acessar [console.cloud.google.com](https://console.cloud.google.com/).
2. No seletor de projeto (topo, ao lado do logo "Google Cloud") → **Novo Projeto**.
3. Nome: `circuloapp` (ou outro à sua escolha) → **Criar**.
4. Selecionar o projeto recém-criado no seletor.

### 2. Configurar a "Tela de permissão OAuth"

1. Menu lateral (☰) → **APIs e serviços** → **Tela de permissão OAuth**.
2. Tipo de usuário: **Externo** → **Criar**.
3. Preencher:
   - **Nome do app**: `CírculoApp`.
   - **E-mail de suporte do usuário**: seu e-mail.
   - **Logotipo** (opcional nesta fase).
   - **Domínio do app / Página inicial** (opcional nesta fase, ainda sem
     domínio definitivo).
   - **E-mail de contato do desenvolvedor**: seu e-mail.
4. **Salvar e continuar** nas telas seguintes (Escopos, Usuários de teste) —
   não é preciso adicionar escopos extras para login básico (nome/e-mail/foto).
5. **Importante**: enquanto o app estiver em modo "Teste" (padrão), só contas
   Google cadastradas como "Usuários de teste" nessa tela conseguem logar.
   Adicione seu próprio e-mail (e de quem mais for testar) ali, ou clique
   **Publicar app** depois para liberar a qualquer conta Google (login básico
   geralmente não exige verificação adicional do Google).

### 3. Criar o Client ID / Client Secret

1. Menu lateral → **APIs e serviços** → **Credenciais**.
2. **+ Criar Credenciais** → **ID do cliente OAuth**.
3. Tipo de aplicativo: **Aplicativo da Web**.
4. Nome: `CírculoApp — Web` (só identificação interna).
5. **Origens JavaScript autorizadas**, adicionar:
   - `http://localhost:3000`
   - `https://metric-deeppink-squid-10.hostingersite.com` (domínio temporário
     da Hostinger em uso — trocar/adicionar o definitivo quando confirmado)
6. **URIs de redirecionamento autorizados**, adicionar (formato exigido pelo
   NextAuth: `/api/auth/callback/<provedor>`):
   - `http://localhost:3000/api/auth/callback/google`
   - `https://metric-deeppink-squid-10.hostingersite.com/api/auth/callback/google`
7. **Criar**. O Google mostra o **Client ID** e o **Client Secret** — copiar
   os dois (o Secret só aparece inteiro nesse momento; se perder, gera-se um
   novo na mesma tela depois).

### 4. Cadastrar as credenciais

- **Desenvolvimento** (`.env.local`, nunca versionado):
  ```
  AUTH_GOOGLE_ID=<client id copiado>
  AUTH_GOOGLE_SECRET=<client secret copiado>
  ```
  **Não** cadastrar `AUTH_URL` localmente — em `localhost:3000` o `Host` da
  requisição já vem certo; fixar `AUTH_URL` obrigaria trocar o valor toda vez
  que a porta mudasse.
- **Produção**: cadastrar `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` e também
  `AUTH_URL=https://metric-deeppink-squid-10.hostingersite.com` no painel
  "app Node.js" da Hostinger (variáveis de ambiente) e reiniciar a aplicação
  depois. `AUTH_URL` é necessário em produção porque o proxy da Hostinger não
  repassa o `Host` público real para o processo Node (mesmo problema já
  diagnosticado em "Meu Amigo José") — sem ele, o NextAuth monta a URL de
  callback errada e o Google recusa com `redirect_uri_mismatch`.

### 5. Gerar o `AUTH_SECRET`

```bash
npx auth secret
# ou, sem instalar nada:
openssl rand -base64 33
```

Colar o valor gerado em `AUTH_SECRET` (`.env.local` em dev; painel da
Hostinger em produção — pode usar o mesmo valor ou um diferente por
ambiente).

### Se o domínio mudar depois

Atualizar, na tela de **Credenciais** do Google Cloud Console, as **Origens
JavaScript autorizadas** e os **URIs de redirecionamento** com o novo
domínio; atualizar também `AUTH_URL` no painel da Hostinger e reiniciar a
aplicação. Sem isso, o login para de funcionar em produção.

## Histórico

- 2026-12-25 — Criação do documento na Fase 2.
- 2026-12-26 — `trustHost: true` adicionado (bug de produção); passo a passo
  de configuração do Google Cloud Console documentado.
- 2026-12-26 — Fase 3: RN-PERM-006 (bypass de permissão do admin, só na
  própria conta) documentada; pendência de provisionar
  `phenriquemachado26@gmail.com` como primeiro admin em produção registrada.
- 2026-12-26 — Primeiro login real em produção confirmado, conta já com
  `papel: admin` — pendência de provisionamento resolvida.
- 2026-12-26 — RN-PERM-007: permissões do admin passam a ser persistidas
  como habilitadas no banco (self-heal em `obterOuCriarConta` + promoção
  manual), não só bypass em runtime; logout movido para o `Header`,
  acessível de qualquer tela autenticada, via nova Server Action `sairAction`.
- 2026-12-26 — Correções pós-teste real da Fase 4: Google provider ganhou
  `prompt: "select_account"` (sem isso, login reaproveitava a última conta
  Google usada, sem seletor); `sairAction` ganhou `redirectTo: "/"` (sem
  isso, logout voltava para a URL de origem, mostrando o prompt de login da
  própria tela em vez da tela principal).
# Sessão do app Android

O login nativo usa Google Sign-In via `expo-auth-session`. O app envia somente o
Google ID token para `POST /api/mobile/auth`; o backend consulta o endpoint
oficial `tokeninfo`, exige email verificado e valida `aud` contra `AUTH_GOOGLE_ID`
ou `AUTH_GOOGLE_ANDROID_ID`. O token de sessão próprio é JWT HS256 assinado com
`AUTH_SECRET`, tem issuer `circuloapp`, audience `circuloapp-mobile` e duração de
30 dias. O app persiste-o em `expo-secure-store` e envia Bearer nas rotas móveis.
Sair interrompe o rastreamento e apaga a localização própria antes de remover o
token local.

OAuth nativo está configurado em `mobile/app.json` com os Client IDs web e
Android do projeto Google OAuth. O ID Android corresponde ao pacote
`com.circuloapp.mobile` e ao SHA-1 da assinatura EAS criada para este app. O
Client ID já está cadastrado como `AUTH_GOOGLE_ANDROID_ID` no ambiente da
Hostinger do CírculoApp, que foi reiniciado. O
consentimento Google está em modo de teste, então as contas usadas precisam ser
incluídas como usuários de teste. Nunca incluir segredos de servidor ou chaves
privadas no app.

