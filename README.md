# CírculoApp

Aplicação de compartilhamento voluntário de localização entre pessoas de confiança, com consentimento mútuo e direcional.

## Descrição

CírculoApp é uma aplicação projetada para permitir que você compartilhe sua localização com pessoas de confiança (seu "círculo") apenas com quem você deseja e quando desejar. Cada vínculo é direcional — se você permite que alguém veja sua localização, isso não significa automaticamente que você consegue vê-lo.

**Importante:** CírculoApp não é um serviço de emergência. É uma forma segura e privada de manter seus entes queridos próximos.

## Stack

- **Frontend web:** Next.js (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + shadcn/ui
- **Backend:** Next.js API Routes + Server Actions (a partir da Fase 2)
- **Banco de dados:** MySQL (Hostinger) — a partir da Fase 2
- **Autenticação:** Google OAuth via NextAuth.js — a partir da Fase 2
- **App nativo:** React Native + Expo (EAS Build) — scaffold vazio nesta fase
- **Deployment:** Hostinger (app Node.js, Phusion Passenger)

## Começando

### Pré-requisitos

- Node.js 20+
- npm ou yarn

### Instalação

```bash
npm install
```

### Desenvolvimento

```bash
npm run dev
```

Acesse `http://localhost:3000` no seu navegador.

### Build

```bash
npm run build
```

### Produção (simula deploy em Hostinger)

```bash
npm run build && npm start
```

### Testes e qualidade

```bash
# Testes unitários (Vitest)
npm run test

# TypeScript check
npm run typecheck

# ESLint
npm run lint
```

## Status do projeto

**Fase 1 — Fundação publicável (em andamento)**

Consulte `docs/Progresso.md` e `docs/Arquitetura.md` para o roadmap completo.

## Governança

Este projeto segue o protocolo de governança descrito em `CLAUDE.md` (instruções globais) e complementado em `./CLAUDE.md` (instruções locais).

Documentação técnica:

- `docs/RegrasNegocio.md` — Regras de negócio, tela por tela
- `docs/Arquitetura.md` — Decisões arquiteturais (ADRs) e camadas
- `docs/Organograma.md` — Mapa de módulos e fluxos
- `docs/Infraestrutura.md` — Deploy, build, variáveis de ambiente
- `docs/Frontend.md` — Design system, componentes, acessibilidade
- `docs/Progresso.md` — Timeline de fases e tarefas concluídas
- `docs/Memoria.md` — Decisões, armadilhas, aprendizados
- `docs/RAG.md` — Estratégia de recuperação de contexto

## Autor

Paulo Henrique Machado — desenvolvedor e proprietário do projeto.
