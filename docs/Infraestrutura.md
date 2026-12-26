# Infraestrutura — CírculoApp

## Hospedagem

- Provedor: Hostinger, mesma conta usada pelo projeto "Meu Amigo José".
- Recurso: "app Node.js" via hPanel (Phusion Passenger) — sem Docker.
- Domínio/subdomínio: **ainda não confirmado pelo usuário** — pendência que
  bloqueia o deploy real (não bloqueia o desenvolvimento local).
- Plano Hostinger exato (compartilhado vs. Business): assumido igual ao de
  "Meu Amigo José" por instrução do usuário; não há confirmação textual do
  nome exato do plano — reconfirmar antes do primeiro deploy real.

## Build e entrypoint

- `next build --webpack` gera saída `output: "standalone"` em `.next/standalone`.
- `server.js` na raiz é o entrypoint exigido pelo Phusion Passenger — carrega
  variáveis de ambiente via `@next/env` e delega para
  `.next/standalone/server.js`.
- `npm start` roda `node server.js` (simula localmente o comportamento do
  hPanel).

## Variáveis de ambiente

Nenhuma variável sensível é necessária na Fase 1 (sem auth, sem banco). A
partir da Fase 2, replicar o padrão de "Meu Amigo José": `MYSQL_HOST`,
`MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `AUTH_SECRET`,
`AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_URL`. Nunca commitar valores reais
— apenas `.env.example` com nomes de variável, sem valores.

## CI

GitHub Actions (`.github/workflows/ci.yml`): lint, typecheck, test, build —
roda em cada push/PR. Não faz deploy (deploy é manual e exige autorização
explícita por publicação, conforme `CLAUDE.md`).

## Deploy (ainda não executado)

Pendente até:

1. Confirmação de domínio/subdomínio.
2. Confirmação do plano Hostinger.
3. Autorização explícita do usuário para o escopo específico de publicação
   (commit → push → deploy), com resumo do diff e plano de rollback.

## App nativo (mobile/)

Scaffold Expo vazio nesta fase. Build via EAS (cloud), sem depender de macOS
local. Nenhuma conta Apple Developer / Google Play configurada ainda — ver
ADR-004 em `docs/Arquitetura.md` para os custos e riscos envolvidos.

## Histórico

- 2026-12-25 — Criação do documento na Fase 1 (gatilho: `server.js`, build e
  preparo de deploy).
