# Arquitetura — CírculoApp

## Visão geral

Monorepo com uma aplicação web (Next.js, App Router) e, a partir das Fases
2/4/5, um app nativo (React Native + Expo) em `mobile/`, ambos consumindo a
mesma API web hospedada na Hostinger. Sem Docker. Sem ORM.

## Decisões (ADR)

### ADR-001 — Stack web: Next.js + Tailwind CSS + shadcn/ui

Mesmo padrão já usado e validado em produção no projeto "Meu Amigo José" (mesmo
usuário, mesma conta Hostinger). Reduz risco de infraestrutura desconhecida:
reaproveita o padrão de `server.js` + `next build --webpack` + deploy via app
Node.js (Phusion Passenger) já comprovado.

### ADR-002 — Monorepo com `mobile/` para o app nativo

O app nativo (React Native + Expo) vive na mesma raiz de repositório, em
`mobile/`, consumindo a mesma API do Next.js (`app/api/` quando existir). Um
repositório só simplifica a governança documental (um `CLAUDE.md`, um
`docs/Progresso.md`) e a rastreabilidade de regras de negócio compartilhadas
entre as duas superfícies. Scaffold criado vazio na Fase 1; funcionalidade real
a partir das Fases 2 (auth mobile) e 4/5 (vínculos, mapa, localização em
segundo plano).

### ADR-003 — Deploy: Hostinger, app Node.js (Phusion Passenger), sem Docker

Hostinger (shared/Business via hPanel) não oferece runtime Docker para este
tipo de plano. O padrão do recurso "app Node.js" exige um `server.js` na raiz
como entrypoint e usa Phusion Passenger para gerenciar o processo. Build usa
`next build --webpack` (saída `output: "standalone"`), pelo mesmo motivo
documentado em "Meu Amigo José": evitar incompatibilidades do Turbopack em
produção nesse ambiente.

### ADR-004 — App nativo com captura de localização em segundo plano real

Decisão tomada explicitamente pelo usuário (2026-12-25), mesmo com os riscos
documentados: captura de localização com app fechado/tela bloqueada não é
confiável em PWA/navegador, especialmente no iOS. Solução: React Native +
Expo (com EAS Build, para não depender de macOS local) + biblioteca nativa de
background geolocation. Isso implica:

- Necessidade de conta Apple Developer Program (~US$99/ano) e Google Play
  Developer (~US$25 único) — fora do orçamento de hospedagem Hostinger.
- Revisão de loja mais rigorosa (declaração de uso de localização em segundo
  plano, justificativa de propósito).
- Necessidade de pelo menos um dispositivo físico iOS e um Android para
  validar o comportamento (emulador/simulador não reproduz background
  location de forma confiável).
- UX obrigatória: toggle de pausa que interrompe a coleta em segundo plano de
  verdade (RN-MAPA-001), e comunicação clara ao titular sobre o consumo de
  bateria — não pode virar "rastreamento oculto" (seção 8 do prompt mestre).

### ADR-005 — Banco de dados: MySQL sem ORM (a partir da Fase 2)

Mesmo padrão de "Meu Amigo José": MySQL hospedado na Hostinger, acesso via
`mysql2/promise`, SQL parametrizado direto, sem ORM. Detalhar schema completo
em migração versionada quando a Fase 2 começar.

### ADR-006 — Autenticação: NextAuth.js + Argon2id (a partir da Fase 2)

NextAuth.js para o fluxo Google OAuth do PBI02; Argon2id via `hash-wasm` caso
seja necessário algum fallback de credencial local (a confirmar na Fase 2 —
o prompt mestre não exige senha própria, só Google + biometria/passkey).

## Camadas

- **Apresentação**: `app/` (Next.js App Router), componentes em `components/`.
- **Regras de negócio**: a partir da Fase 2, em `lib/` (Server Actions e
  validações) — ainda não existe nesta fase.
- **Persistência**: a partir da Fase 2, MySQL via `mysql2/promise`.
- **Integrações externas**: Google OAuth (Fase 2), biometria/WebAuthn (Fase 2/6),
  provedor de mapa a definir (Fase 5).

## Histórico

- 2026-12-25 — Criação do documento na Fase 1, com ADR-001 a ADR-006.
