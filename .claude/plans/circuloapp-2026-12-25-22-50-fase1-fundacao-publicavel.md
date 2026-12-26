# Plano: Fase 1 — Fundação publicável (CírculoApp)

## Objetivo

Criar a estrutura inicial do projeto CírculoApp: site responsivo com página inicial,
navegação demonstrativa (sem dados reais nem ações funcionais), README, CI básico e
preparo de deploy no padrão Hostinger já usado em "Meu Amigo José" — sem publicar nada
ainda. Deixar a governança documental (CLAUDE.md local + `docs/`) funcionando desde já,
para que qualquer ferramenta (incluindo Codex, fora desta sessão) saiba onde o projeto
parou e o que falta.

## Contexto

- Especificação: `CirculoApp_Prompt_Mestre_e_Historias_de_Usuario.txt` (fornecido pelo
  usuário), seção 9 (Fase 1) e PBI 01.
- Protótipo visual de referência: `CírculoApp - Protótipo Web e Mobile (1).html`
  (Downloads do usuário) — é uma demonstração interativa com login falso e dados
  fictícios. **Fase 1 não replica o login nem os dados fictícios como reais** (regra
  explícita da Fase 1: "Sem dados reais, sem login fictício apresentado como real").
  O protótipo serve só de referência de identidade visual (paleta indigo/slate,
  tipografia Inter, formato de cartão/avatar).
- Stack confirmada pelo usuário: mesmo modelo de "Meu Amigo José" — Next.js (App
  Router) + Tailwind CSS + shadcn/ui, sem Docker, deploy via recurso "app Node.js"
  (Phusion Passenger) do hPanel Hostinger, `server.js` na raiz, `next build --webpack`.
  MySQL e NextAuth entram só na Fase 2.
- Nativo (React Native + Expo/EAS) confirmado para entrar em paralelo a partir das
  Fases 2/4, não isolado no fim — nesta fase só o scaffold vazio, em `mobile/`.

## Arquivos envolvidos

- `CLAUDE.md` (novo, raiz do projeto)
- `docs/RegrasNegocio.md`, `docs/Arquitetura.md`, `docs/Organograma.md`,
  `docs/RAG.md`, `docs/Progresso.md`, `docs/Memoria.md`, `docs/Harness.md`,
  `docs/Infraestrutura.md`, `docs/Frontend.md` (novos)
- `package.json`, `next.config.mjs`, `tsconfig.json`, `eslint.config.mjs`,
  `server.js`, `.gitignore`, `.env.example`, `README.md` (novos, raiz)
- `app/` (App Router: `layout.tsx`, `page.tsx` — home, `not-found.tsx`,
  `mapa/page.tsx`, `pessoas/page.tsx`, `perfil/page.tsx`, `configuracoes/page.tsx` —
  shells demonstrativos)
- `components/` (header, nav demonstrativa, cartão de identidade visual)
- `.github/workflows/ci.yml` (lint, typecheck, test, build)
- `tests/unit/` (smoke tests Vitest)
- `mobile/` (scaffold Expo vazio, sem telas reais)

## Etapas

1. Governança: criar `CLAUDE.md` local e os 9 documentos de `docs/` aplicáveis
   nesta fase (eu, inline, com o contexto da especificação já lido nesta conversa).
2. Delegar ao Coder (subagente, modelo Haiku) o scaffold completo: Next.js +
   Tailwind + shadcn/ui, páginas demonstrativas, 404, `server.js`, CI, testes
   mínimos, scaffold `mobile/` Expo vazio.
3. Validator (subagente, Sonnet): revisar aderência ao plano, às regras de negócio
   (nenhuma ação funcional/dado real em telas pendentes) e à tabela de sincronização.
4. Tester (subagente, Haiku): rodar lint, typecheck, test, build; registrar resultado.
5. Security Specialist (subagente, Sonnet): revisar headers de segurança, ausência
   de segredos, CSP básica, `.gitignore`.
6. Consolidar resultado, corrigir o que for `REJECTED`, repetir revisões afetadas.
7. Commit local (sem push — não há remote configurado). Não há deploy nesta etapa.

## Sincronização de documentação

Estado **previsto** de cada documento ao fim desta tarefa.

| Documento                | Previsto    | Motivo                                                              |
| ------------------------ | ----------- | -------------------------------------------------------------------- |
| `docs/RegrasNegocio.md`  | criado      | Primeira vez — regras da Fase 1/PBI01 extraídas do prompt mestre     |
| `docs/Arquitetura.md`    | criado      | Primeira vez — stack, ADRs (Next.js, Hostinger Passenger, monorepo)   |
| `docs/Organograma.md`    | criado      | Primeira vez — mapa inicial de módulos (web + mobile scaffold)        |
| `docs/Infraestrutura.md` | criado      | Gatilho: `server.js`, build, variáveis de ambiente futuras            |
| `docs/API.md`            | n/a         | Sem API própria nesta fase (sem auth, sem backend de dados ainda)     |
| `docs/Frontend.md`       | criado      | Gatilho: componentes e design system definidos nesta fase             |
| `docs/Auth.md`           | n/a         | Login Google real só na Fase 2                                       |
| `docs/RAG.md`            | criado      | Primeira vez — ordem de recuperação de contexto do projeto            |
| `docs/Progresso.md`      | atualizado  | Sempre — linha da Fase 1                                              |
| `docs/Memoria.md`        | criado      | Primeira vez — decisões e armadilhas da fundação do projeto           |
| `docs/Harness.md`        | criado      | Primeira vez — fluxo multiagente deste projeto                        |

## Validação

- [ ] Validator aprovou.
- [ ] Tester aprovou.
- [ ] Security Specialist aprovou.
- [ ] Tabela de sincronização preenchida com o estado real e conferida contra o diff.
- [ ] Documentos condicionais cujo gatilho disparou foram criados.
- [ ] `docs/Progresso.md` atualizado.

## Riscos e decisões pendentes

- Identidade visual é provisória (baseada no protótipo fornecido, não é aprovação
  final de design).
- Domínio/subdomínio da Hostinger e confirmação do plano de hospedagem ainda não
  foram informados — bloqueia deploy real, não bloqueia esta fase (local only).
- Nenhum repositório remoto configurado — commit fica local até o usuário indicar
  destino (GitHub próprio, etc.) e autorizar push.
- Fora do escopo autorizado nesta tarefa: login Google real, banco de dados,
  deploy/publicação na Hostinger, push para remoto, telas funcionais de
  Mapa/Pessoas/Perfil/Configurações, app nativo funcional (só scaffold vazio).
