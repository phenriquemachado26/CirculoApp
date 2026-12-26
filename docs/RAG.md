# Recuperação de contexto (RAG) — CírculoApp

Ordem obrigatória antes de leitura ampla de código, herdada de
`~/.claude/CLAUDE.md`:

1. `docs/RegrasNegocio.md` — perguntas sobre comportamento ou regra de negócio.
2. `CirculoApp_Prompt_Mestre_e_Historias_de_Usuario.txt` (fora deste
   repositório, na pasta de Downloads do usuário) — fonte original das
   histórias de usuário; consultar quando `RegrasNegocio.md` não cobrir o
   detalhe necessário.
3. `observation_search` / `query_corpus` / `claude.mem` — indisponíveis nesta
   instalação até confirmação; se disponíveis futuramente, usar antes de
   releitura ampla de código.
4. `smart_search` → `smart_outline` → `smart_unfold` — localizar o símbolo
   antes de abrir o arquivo inteiro, quando disponível.
5. Leitura completa de arquivos — apenas nos arquivos identificados nos passos
   anteriores.

Recuperar não substitui ler quando a resposta precisa ser exata: antes de
editar um arquivo, ao verificar se uma regra `⚠ inferida` é real, e ao auditar
segurança, ler o código.

## Nunca indexar

- `.env` e variantes.
- Segredos, chaves privadas, certificados, tokens.
- Strings de conexão com credenciais.
- Dumps ou fixtures com dados pessoais reais.
- Coordenadas de localização de usuários reais.

## Operações caras (opt-in)

`/learn-codebase` (leitura integral do código-fonte) e `/graphify` sobre
repositório grande exigem confirmação explícita do usuário antes de rodar.

## Histórico

- 2026-12-25 — Criação do documento na Fase 1.
