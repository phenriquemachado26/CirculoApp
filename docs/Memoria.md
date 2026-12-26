# Memória — CírculoApp

Aprendizados, decisões com motivo e armadilhas de ambiente. Não registrar
segredos, tokens, chaves ou dados pessoais aqui.

## Decisões com motivo

- **Mesmo modelo de "Meu Amigo José" para a stack e o deploy** — decisão do
  usuário (2026-12-25), para reduzir risco de infraestrutura desconhecida na
  Hostinger: Next.js + Tailwind + shadcn/ui, sem Docker, app Node.js via
  Phusion Passenger, MySQL sem ORM. Ver ADR-001/003/005 em
  `docs/Arquitetura.md`.
- **App nativo antecipado para as Fases 2/4/5, não isolado na Fase 6** —
  decisão do usuário (2026-12-25): precisa de captura de localização real em
  segundo plano assim que vínculos e mapa existirem. Ver ADR-004 em
  `docs/Arquitetura.md` para os custos/riscos aceitos.
- **Fase 1 não replica o login nem os dados fictícios do protótipo HTML como
  reais** — o protótipo fornecido (`CírculoApp - Protótipo Web e Mobile
  (1).html`) é uma demonstração interativa com login falso (Paulo/Maria) e
  dados sintéticos; serve só de referência visual. Regra textual da Fase 1 no
  prompt mestre: "sem dados reais, sem login fictício apresentado como real".

## Aprendizados do fluxo multiagente

- Na revisão da Fase 1, o subagente Tester reportou `REJECTED` (lint, typecheck,
  teste e build todos falhando), mas ao rodar os mesmos 4 comandos
  diretamente logo em seguida, todos passaram limpos. Causa provável:
  execução concorrente com os outros subagentes de revisão sobre o mesmo
  `node_modules`/cache, ou um erro transitório do próprio subagente. Lição:
  um veredito `REJECTED` de teste automatizado não dispensa reproduzir o erro
  você mesmo antes de "corrigir" algo que pode já estar funcionando — evita
  retrabalho em cima de um relato de teste incorreto.
- O Security Specialist encontrou um problema real: `.gitignore` só cobria
  `.env.local`/`.env.*.local`/`.env.production.local`, não um padrão genérico
  — variantes como `.env.production` (sem `.local`) vazariam para o Git.
  Corrigido para `.env*` + `!.env.example`.

## Armadilhas de ambiente

- O usuário trabalha no Windows (não macOS) — builds iOS do app nativo
  precisam passar por EAS Build (nuvem), nunca assumir Xcode local disponível.
- A pasta do projeto estava vazia e fora de um repositório Git até a Fase 1 —
  não presumir histórico anterior.
- Nenhum remote Git configurado ainda — não tentar `git push` sem perguntar
  primeiro para onde.

## Continuidade entre ferramentas (Claude Code ↔ Codex)

O usuário alterna entre este ambiente e outra ferramenta ("Codex") para
desenvolver o mesmo projeto. Antes de considerar uma tarefa concluída em
qualquer uma das duas pontas, atualizar `docs/Progresso.md` (o que foi feito,
o que falta) e esta `docs/Memoria.md` (decisões/armadilhas não óbvias) o
suficiente para a outra ferramenta retomar sem perder contexto.

## Histórico

- 2026-12-25 — Criação do documento na Fase 1.
