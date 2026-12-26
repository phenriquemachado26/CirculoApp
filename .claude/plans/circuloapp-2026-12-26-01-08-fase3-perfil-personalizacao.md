# Plano: Fase 3 — Perfil e personalização

## Objetivo

Implementar a Fase 3 do roadmap (PBI 04 — Meu perfil): campos opcionais de
perfil (nome de exibição, apelido, avatar), catálogo de 10 avatares
(AV01–AV10), acessibilidade. Além disso, por pedido explícito do usuário
nesta sessão:

1. Mapa, Pessoas, Perfil e Configurações passam a exigir autenticação antes
   de qualquer conteúdo (hoje, visitante anônimo vê um shell demonstrativo —
   RN-PERM-004 — isso muda).
2. Administrador tem as três permissões individuais (perfil/vínculos/mapa)
   liberadas automaticamente para a PRÓPRIA conta (não precisa que outro
   admin libere) — confirmado via pergunta ao usuário: isso NÃO inclui ver
   dados de outras contas (RN-VINCULO-001/002, RN-PRIV-002 continuam
   valendo).
3. Primeiro admin será `phenriquemachado26@gmail.com` — o script de
   bootstrap (`scripts/provisionar-admin.mjs`) precisa ser rodado pelo
   usuário contra o banco de produção (eu não tenho acesso — host MySQL da
   Hostinger é loopback-only); documentar o procedimento claramente.

## Contexto

- Sem ambiente de teste (ADR-010): este push vai direto para produção via
  integração Git da Hostinger. Verificação local tem que ser rigorosa.
- Pessoas/Mapa continuam como shells para quem já tem permissão (lógica real
  de vínculos/localização é Fase 4/5) — só o gate de autenticação muda.
- Perfil ganha funcionalidade real nesta fase (não é mais shell).
- `verificarPermissao` hoje não dá bypass a admin — precisa mudar.

## Arquivos envolvidos

- `db/migrations/002-perfis.sql` (novo)
- `lib/perfil/avatares.ts` (novo catálogo de 10 avatares)
- `lib/actions/perfil.ts` (novo — obter/atualizar perfil)
- `lib/auth/permissoes.ts` (bypass de admin)
- `components/RequerLogin.tsx` (novo — prompt de login compartilhado)
- `components/PerfilForm.tsx` (novo — client component do formulário)
- `app/perfil/page.tsx`, `app/mapa/page.tsx`, `app/pessoas/page.tsx`,
  `app/configuracoes/page.tsx` (gate de login + bypass admin)
- `app/page.tsx` (copy dos links demonstrativos, agora exigem login)
- `docs/RegrasNegocio.md`, `docs/Arquitetura.md`, `docs/Frontend.md`,
  `docs/API.md`, `docs/Auth.md`, `docs/Organograma.md`,
  `docs/Infraestrutura.md`, `docs/Progresso.md`, `docs/Memoria.md`

## Etapas

1. Migração `perfis` (conta_id PK/FK, nome_exibicao, apelido, avatar_slug,
   atualizado_em).
2. Catálogo de avatares (10, ícones lucide-react + rótulo + alt text).
3. `verificarPermissao` aceita `papel` opcional; `papel === "admin"` retorna
   `true` sem consulta (RN-PERM-006).
4. Server Action `atualizarPerfil`: contaId sempre da sessão (nunca do
   cliente), valida tamanho dos campos opcionais, aceita tudo vazio, upsert
   idempotente, mensagens de erro/sucesso.
5. `components/RequerLogin.tsx`: prompt "Faça login para continuar" com
   botão "Entrar com Google" (reaproveita padrão de `app/page.tsx`).
6. Reescrever `app/mapa/page.tsx`, `app/pessoas/page.tsx` e
   `app/configuracoes/page.tsx`: branch "sem sessão" vira `RequerLogin`
   (shells de Mapa/Pessoas continuam iguais para quem já tem permissão).
7. Reescrever `app/perfil/page.tsx`: `RequerLogin` sem sessão; `PerfilForm`
   real (não mais shell) para quem tem permissão.
8. Atualizar `app/page.tsx` (copy dos 4 links demonstrativos).
9. Rodar `node scripts/provisionar-admin.mjs --email=phenriquemachado26@gmail.com`
   **não é executável por mim** (banco só acessível a partir do ambiente da
   Hostinger) — documentar passo a passo para o usuário rodar.
10. Sincronização de documentação completa (tabela abaixo).
11. Verificação local: lint/typecheck/test/build + inspeção visual (dado o
    incidente de Tailwind, não confiar só em "build passou").
12. Validator + Security Specialist (subagentes) sobre o resultado.
13. Commit + push para `main` — que já é o deploy real (ADR-010).

## Sincronização de documentação

| Documento                | Previsto    | Motivo                                                        |
| ------------------------ | ----------- | -------------------------------------------------------------- |
| `docs/RegrasNegocio.md`  | atualizado  | E-PERFIL confirmada; RN-PERM-004 revogada; RN-AUTH-008, RN-PERM-006, RN-PERFIL-001 novas; T-02/T-03/T-04/T-05 atualizadas |
| `docs/Arquitetura.md`    | atualizado  | Nova camada de perfil, decisão de bypass de admin             |
| `docs/Organograma.md`    | atualizado  | Fluxo de acesso muda (login antes de qualquer tela)            |
| `docs/Infraestrutura.md` | atualizado  | Nova migração `002-perfis.sql`; procedimento de bootstrap do admin real |
| `docs/API.md`            | atualizado  | Nova Server Action `atualizarPerfil`/`obterPerfil`             |
| `docs/Frontend.md`       | atualizado  | Componentes novos: avatar picker, `RequerLogin`, `PerfilForm`   |
| `docs/Auth.md`           | atualizado  | Bypass de admin documentado; procedimento de bootstrap real    |
| `docs/RAG.md`            | sem alteração | Nenhuma mudança de fonte indexada                            |
| `docs/Progresso.md`      | atualizado  | sempre                                                         |
| `docs/Memoria.md`        | atualizado  | Decisão de admin bypass, decisão de sem ambiente de teste      |
| `docs/Harness.md`        | sem alteração | Fluxo multiagente não muda                                   |

## Validação

- [ ] Validator aprovou.
- [ ] Tester aprovou (eu mesmo reverifico lint/typecheck/test/build).
- [ ] Security Specialist aprovou.
- [ ] Tabela de sincronização preenchida com o estado real.
- [ ] `docs/Progresso.md` atualizado.

## Riscos e decisões pendentes

- Sem ambiente de teste: push = produção. Mitigação: verificação local mais
  rigorosa, inspeção do HTML/CSS renderizado, não só comandos passando.
- Bootstrap do admin real depende do usuário rodar o script (sem acesso meu
  ao banco de produção) — documentar e deixar claro como pendência.
- Avatares: usando ícones lucide-react (já dependência do projeto) em vez de
  ilustrações originais encomendadas — decisão pragmática para o MVP, dentro
  do espírito "neutras, com alternativas textuais, distinção visual" do
  prompt mestre; pode ser substituído por ilustrações de verdade depois sem
  mudar o schema (só os slugs/arquivo de catálogo).
