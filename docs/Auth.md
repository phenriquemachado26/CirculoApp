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
| `admin` | Configurações (gestão de permissões de outras contas). Sem acesso automático à localização ou aos vínculos de ninguém — isso continua exigindo consentimento, igual a qualquer outra conta. |

Conta sem uma permissão específica vê, na rota correspondente, um aviso de
"aguardando liberação" (RN-PERM-005) — nunca um erro genérico, nunca dado
real.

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

## Auditoria

Toda mudança de `papel` ou `permissoes` grava uma linha em `auditoria`: ator,
ação, conta-alvo, data, resultado. Nunca grava token, senha ou coordenada.

## Variáveis de ambiente necessárias

Ver `.env.example` e `docs/Infraestrutura.md` para a lista completa
(`AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_URL`,
`MYSQL_*`). Nenhum valor real neste repositório.

## Histórico

- 2026-12-25 — Criação do documento na Fase 2.
