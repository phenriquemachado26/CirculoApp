# Plano: Fase 5 — Mapa (localização voluntária, só web)

## Objetivo

Substituir o shell demonstrativo de `/mapa` por uma tela real: quem compartilha
(sharer) liga/desliga a própria localização pelo navegador; quem observa
(observer, por vínculo ativo) vê um mapa com a última posição conhecida de cada
pessoa vinculada, atualizado por polling periódico. RN-MAPA-001/002/003,
RN-PRIV-001/002.

## Contexto

Decisões confirmadas com o usuário via `AskUserQuestion`:

- Provedor de mapa: **Leaflet + OpenStreetMap** (gratuito, sem chave de API).
- Atualização "em tempo real": **polling periódico no cliente** (sem
  WebSocket/SSE — Hostinger via Phusion Passenger não tem infra de conexão
  persistente; mesmo padrão já usado no resto do app).
- Escopo: **só web** nesta entrega — app nativo (`mobile/`) continua scaffold
  vazio (background real depende de contas Apple/Google Developer ainda não
  compradas).
- Pausar/desativar compartilhamento: **apaga a posição salva** no banco (não
  só marca como inativo) — observador deixa de ver qualquer marcador
  imediatamente, sem dado de posição anterior sobrevivendo.

Autorização por objeto (pedido explícito da Fase 5 no backlog): cada posição
só é visível para quem tem vínculo ativo como `observer` daquele `sharer`
(reaproveita `vinculos.ativo`, mesma tabela/relação da Fase 4) — nunca uma
consulta geral "todas as posições".

## Arquivos envolvidos

- `db/migrations/004-localizacao.sql` (nova tabela `localizacoes`)
- `lib/actions/localizacao.ts` (novo — Server Actions)
- `app/mapa/page.tsx` (reescrita — shell → tela real)
- `components/mapa/CompartilharLocalizacao.tsx` (novo, Client Component)
- `components/mapa/MapaVinculos.tsx` (novo, Client Component, Leaflet via
  `next/dynamic` com `ssr: false`)
- `docs/RegrasNegocio.md` (RN-MAPA-004/005 novas, E-LOCALIZACAO_ATUAL
  confirmada)
- `docs/Arquitetura.md` (ADR-016 — provedor de mapa e mecanismo de
  atualização)
- `docs/API.md`, `docs/Frontend.md`, `docs/Organograma.md`,
  `docs/Progresso.md`, `docs/Memoria.md`, `docs/Infraestrutura.md` (nova
  migração)
- `package.json` (novas dependências: `leaflet`, `react-leaflet`,
  `@types/leaflet`)
- `tests/unit/localizacao.test.ts` (novo)

## Etapas

1. Migração `004-localizacao.sql`: tabela `localizacoes(conta_id PK/FK,
   latitude, longitude, precisao NULL, atualizado_em)` — uma linha por conta
   compartilhando agora; ausência de linha = não está compartilhando.
2. `lib/actions/localizacao.ts`:
   - `atualizarMinhaLocalizacao(latitude, longitude, precisao?)` — upsert na
     própria conta (contaId sempre da sessão), exige permissão "mapa".
   - `pararCompartilhamento()` — `DELETE` da própria linha.
   - `listarLocalizacoesVisiveis()` — localização de cada sharer com vínculo
     ativo em que eu sou observer (`JOIN vinculos ... WHERE observer_conta_id
     = ? AND ativo = true`), join com `contas`/`perfis` para nome.
   - `minhaLocalizacaoAtual()` — para a tela saber se já está compartilhando
     ao carregar (refletir estado real do banco, não assumir "desligado").
3. `components/mapa/CompartilharLocalizacao.tsx`: toggle on/off,
   `navigator.geolocation.watchPosition` quando ligado (throttle de envio),
   chama as Server Actions acima; trata erro de permissão do navegador
   negada (RN-MAPA-003) com mensagem clara.
4. `components/mapa/MapaVinculos.tsx`: Leaflet (`react-leaflet`), um marcador
   por pessoa retornada por `listarLocalizacoesVisiveis`, popup com nome +
   "última atualização"; polling (ex. 20s) enquanto a página estiver aberta;
   estado vazio quando não há ninguém compartilhando ainda.
5. `app/mapa/page.tsx`: RequerLogin → aviso de permissão (padrão já
   existente) → renderiza os dois componentes acima com os dados iniciais já
   carregados no servidor (evita primeira tela vazia até o primeiro poll).
6. Testes unitários das Server Actions (autorização por objeto, contaId
   sempre da sessão, delete ao pausar).
7. `npm install leaflet react-leaflet @types/leaflet`; verificar
   lint/typecheck/test/build.
8. Sincronizar os 11 documentos de governança.

## Sincronização de documentação

| Documento | Previsto | Motivo |
| --- | --- | --- |
| `docs/RegrasNegocio.md` | atualizado | novas RN-MAPA-004/005, E-LOCALIZACAO_ATUAL confirmada |
| `docs/Arquitetura.md` | atualizado | ADR-016 (provedor de mapa + polling) |
| `docs/Organograma.md` | atualizado | novos módulos/fluxo de localização |
| `docs/Infraestrutura.md` | atualizado | nova migração `004-localizacao.sql` |
| `docs/API.md` | atualizado | novas Server Actions de localização |
| `docs/Frontend.md` | atualizado | novos componentes de Mapa |
| `docs/Auth.md` | sem alteração | nenhuma mudança de authn/authz/sessão |
| `docs/RAG.md` | sem alteração | nenhuma mudança de fonte indexada/corpus |
| `docs/Progresso.md` | atualizado | sempre |
| `docs/Memoria.md` | atualizado | decisões (Leaflet, polling, apagar ao pausar) + gotcha de ícone do Leaflet em webpack |
| `docs/Harness.md` | sem alteração | nenhuma mudança de papel/agente/harness |

## Validação

- [ ] Validator aprovou.
- [ ] Tester aprovou.
- [ ] Security Specialist aprovou.
- [ ] Tabela de sincronização preenchida com o estado real e conferida contra o diff.
- [ ] `docs/Progresso.md` atualizado.

## Riscos e decisões pendentes

- Posição "desatualizada" (navegador fechado, sem atualizar há muito tempo)
  continua visível até o próximo pausar/retomar explícito — decisão `⚠
  inferida`, não perguntada explicitamente: mostrar "última atualização" com
  timestamp relativo é a mitigação (honestidade, RN-PRIV-001), sem
  auto-expirar a posição nesta entrega. Usuário pode pedir expiração
  automática depois, se achar necessário.
- Ícone padrão do Leaflet quebra com bundling do webpack (bug conhecido) —
  mitigado apontando os ícones para URLs de CDN (unpkg), registrado em
  `docs/Memoria.md`.
