# CLAUDE.md — CírculoApp

## Ordem obrigatória de leitura

Antes de qualquer plano, leitura de código, comando ou alteração:

1. `~/.claude/CLAUDE.md`
2. `./CLAUDE.md` (este arquivo)
3. `./docs/RegrasNegocio.md`
4. `./docs/Arquitetura.md`
5. `./docs/Organograma.md`
6. `./docs/Infraestrutura.md`, se existir
7. `./docs/API.md`, se existir
8. `./docs/Frontend.md`, se existir
9. `./docs/Auth.md`, se existir
10. `./docs/RAG.md`
11. `./docs/Progresso.md`
12. `./docs/Memoria.md`
13. `./docs/Harness.md`

## Regra extra deste projeto: continuidade entre ferramentas

O usuário alterna entre este ambiente (Claude Code) e outra ferramenta/agente
("Codex") para desenvolver o mesmo projeto. `docs/Progresso.md` e `docs/Memoria.md`
são o elo entre as duas pontas — **toda tarefa concluída, em qualquer uma das
ferramentas, deve deixar essas duas atualizadas** o suficiente para que a outra
ferramenta retome sem reconstruir contexto perdido: o que foi feito, o que falta,
decisões tomadas e porquê, e armadilhas conhecidas do ambiente.

## Regras obrigatórias (herdadas de `~/.claude/CLAUDE.md`)

- Ler o CLAUDE.md global antes deste arquivo.
- Ler este arquivo antes de criar planos ou executar alterações.
- Consultar `docs/RegrasNegocio.md` antes de alterar qualquer comportamento do
  sistema; parar e perguntar se a mudança contradiz regra `confirmada`.
- Seguir o protocolo retrieval-first de `docs/RAG.md` antes de leitura ampla de
  código.
- Criar planos em `.claude/plans/`, sempre na raiz deste projeto.
- Nomear planos com nome da pasta, timestamp e sufixo descritivo.
- Não sobrescrever arquivos sem confirmação.
- Utilizar Planner, Coder, Validator, Tester e Security Specialist em toda tarefa
  não trivial. Coder e Tester em Haiku; Planner, Validator e Security Specialist
  em Sonnet — conforme a tabela `Modelo por papel` de `~/.claude/CLAUDE.md`.
- Uma tarefa só está concluída após aprovação do Validator, Tester e Security
  Specialist, com a tabela de sincronização de documentação preenchida.
- Commit/push para `main` são autopermanentemente autorizados ao fim de toda
  tarefa aprovada (ver seção "Publicação") — e desde 2026-12-26, push para
  `main` **é** o deploy real na Hostinger (integração Git automática, sem
  ambiente de teste/homologação separado). Por isso, verificar com mais rigor
  antes de cada push — ver checklist na seção "Publicação".

## Stack confirmada

- Objetivo: aplicação de compartilhamento voluntário de localização entre pessoas
  de confiança ("Círculo Familiar"), com consentimento mútuo e direcional. Não é
  serviço de emergência.
- Frontend web: Next.js (App Router) + Tailwind CSS + shadcn/ui.
- Backend web: rotas de API do Next.js + Server Actions (a partir da Fase 2 —
  autenticação; Fase 4/5 — vínculos e localização).
- Banco de dados: MySQL (Hostinger), via `mysql2/promise`, sem ORM — a partir da
  Fase 2 (ver `docs/Infraestrutura.md`).
- Autenticação: NextAuth.js (Google OAuth) — a partir da Fase 2 (ver `docs/Auth.md`
  quando existir).
- App nativo: React Native + Expo (com EAS Build) — scaffold vazio nesta fase;
  funcionalidade real (OAuth mobile, localização em segundo plano) a partir das
  Fases 2/4/5, decisão registrada em `docs/Arquitetura.md` (ADR de arquitetura
  nativa).
- Docker: não — deploy via recurso "app Node.js" (Phusion Passenger) do hPanel,
  hospedagem Hostinger, mesmo padrão do projeto "Meu Amigo José" (ver
  `docs/Infraestrutura.md`). Requer `server.js` na raiz e `next build --webpack`.
- Testes: Vitest (unitário) e Playwright (end-to-end), quando aplicável.

## Comandos

Confirmar contra `package.json` real antes de usar:

- Instalação: `npm install`
- Desenvolvimento: `npm run dev`
- Build: `npm run build`
- Lint: `npm run lint`
- Typecheck: `npm run typecheck`
- Testes unitários: `npm run test` (Vitest)
- Produção (local, simula o hPanel): `npm run build && npm start` (usa `server.js`)

## Regras de negócio

- Fonte primária: `CirculoApp_Prompt_Mestre_e_Historias_de_Usuario.txt` (fornecido
  pelo usuário) — consultar antes de `docs/RegrasNegocio.md` quando houver dúvida
  sobre a intenção original de uma história de usuário.
- Consultar `docs/RegrasNegocio.md` antes de alterar telas, fluxos, validações ou
  lógica de decisão.
- Nunca apagar regra: marcar como `revogada`, com data e motivo.
- Regra de privacidade central do projeto (não negociável sem nova autorização
  explícita do usuário): vínculos são direcionais e não transitivos — se B vincula
  C, A não vê nem é informado sobre C. Ver RN-VINCULO-001 em `docs/RegrasNegocio.md`.

## Sincronização de documentação

Regra herdada de `~/.claude/CLAUDE.md`, seção "Sincronização obrigatória de
documentação", que é a fonte única. Replicada aqui para leitura sem o arquivo
global à mão.

Toda tarefa que altere código, configuração, schema, API, autenticação,
infraestrutura ou documentação técnica só está concluída depois que os onze
documentos abaixo forem avaliados e cada um receber um estado explícito:
`atualizado`, `criado`, `sem alteração` ou `n/a`.

| Documento                | Gatilho                                                                                                                                                                     | Sem gatilho             |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| `docs/RegrasNegocio.md`  | comportamento, validação, permissão, máquina de estado ou regra de cálculo mudou                                                                                            | `sem alteração`          |
| `docs/Arquitetura.md`    | camada, módulo, padrão, dependência, fluxo de dados, schema ou decisão arquitetural mudou                                                                                   | `sem alteração`          |
| `docs/Organograma.md`    | módulo, camada, fluxo de negócio, tela, integração externa ou relação entre componentes mudou de forma que o diagrama fique desatualizado                                   | `sem alteração`          |
| `docs/Infraestrutura.md` | Docker, Compose, deploy, rede, volume, variável de ambiente, build ou observabilidade mudou                                                                                 | `sem alteração` / `n/a`  |
| `docs/API.md`            | rota, método, payload, header, código HTTP, autenticação de endpoint, paginação ou filtro mudou                                                                             | `sem alteração` / `n/a`  |
| `docs/Frontend.md`       | componente, tela, rota de UI, token de design, padrão de estado ou acessibilidade mudou                                                                                     | `sem alteração` / `n/a`  |
| `docs/Auth.md`           | authn, authz, sessão, token, papel, permissão ou política de senha mudou                                                                                                    | `sem alteração` / `n/a`  |
| `docs/RAG.md`            | fonte indexada, corpus, exclusão de segurança ou capacidade do ambiente mudou                                                                                               | `sem alteração`          |
| `docs/Progresso.md`      | **sempre** — toda tarefa concluída gera uma linha                                                                                                                           | nunca `sem alteração`    |
| `docs/Memoria.md`        | aprendizado não óbvio, armadilha de ambiente, comando descoberto ou decisão com motivo                                                                                      | `sem alteração`          |
| `docs/Harness.md`        | papel, agente, fluxo de aprovação ou ferramenta do harness mudou                                                                                                            | `sem alteração`          |

Documentos condicionais — estado atual:

- `docs/Infraestrutura.md`: criado na Fase 1, atualizado na Fase 2 (variáveis
  de ambiente de auth/banco, migração inicial, script de bootstrap do admin).
- `docs/API.md`: criado na Fase 2 (NextAuth + Server Actions de permissões).
- `docs/Frontend.md`: criado na Fase 1, atualizado conforme novos componentes.
- `docs/Auth.md`: criado na Fase 2 (login Google, sessão, papéis, bootstrap
  do admin).

## Publicação (commit remoto / push / deploy)

- Remote Git confirmado pelo usuário (2026-12-25):
  `https://github.com/phenriquemachado26/CirculoApp.git`.
- **Regra permanente, pedida explicitamente pelo usuário em 2026-12-25: o Git
  deve sempre estar atualizado.** Ao final de toda tarefa/fase aprovada pelo
  fluxo multiagente (Validator + Tester + Security Specialist), commitar e
  fazer push para o remote acima **sem precisar perguntar de novo a cada vez**
  — a autorização de manter o Git atualizado já é permanente para este
  repositório.
- **Mudança confirmada pelo usuário em 2026-12-26: NÃO há ambiente de teste/
  homologação separado — só o ambiente real (produção).** A Hostinger tem
  integração Git configurada no painel: todo `git push` para `main` dispara
  automaticamente `npm install` + `npm run build` + deploy real em
  `metric-deeppink-squid-10.hostingersite.com` (confirmado por log de build
  real visto pelo usuário). **Portanto, a partir de 2026-12-26, "commit/push
  para o GitHub" e "deploy na Hostinger" são a MESMA ação** — não existem mais
  como gates separados. Isso **eleva o risco de cada push**: não há rede de
  segurança (sem staging) entre um bug e o usuário final ver o site quebrado.
  Antes de cada push para `main`:
  - rodar `npm run lint && npm run typecheck && npm run test && npm run build`
    e confirmar os quatro passando (eu mesmo, não só o subagente Tester —
    ver lição em `docs/Memoria.md` sobre falso-negativo/falso-positivo);
  - para mudanças que afetam o que é renderizado (CSS, layout, fluxo de
    login), inspecionar o resultado real (conteúdo do HTML/CSS gerado,
    `npm start` local), não só o código-fonte — ver o incidente de Tailwind
    não compilado em `docs/Memoria.md`;
  - rodar `git status` para revisar o que está sendo incluído e conferir que
    nenhum segredo (`.env`, credenciais) está sendo commitado.
- Deploy manual avulso (fora do fluxo de `git push`, ex.: upload direto pelo
  painel) continua exigindo autorização própria e específica, já que foge do
  fluxo automático acima.

## Referências

Documentos permanentes:

- Regras de negócio: `docs/RegrasNegocio.md`
- Arquitetura: `docs/Arquitetura.md`
- Organograma: `docs/Organograma.md`
- RAG: `docs/RAG.md`
- Harness: `docs/Harness.md`
- Progresso: `docs/Progresso.md`
- Memória: `docs/Memoria.md`

Documentos condicionais (criados sob demanda, ver seção acima):

- Infraestrutura: `docs/Infraestrutura.md`
- Frontend: `docs/Frontend.md`
- API: `docs/API.md`
- Auth: `docs/Auth.md`
