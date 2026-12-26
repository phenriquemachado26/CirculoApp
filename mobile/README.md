# CírculoApp — App Nativo (mobile/)

## Status: Scaffold vazio (Fase 1)

Este diretório contém o scaffold vazio do app nativo de CírculoApp, desenvolvido com React Native + Expo.

**Nenhuma funcionalidade real está implementada nesta fase.**

## Roadmap

- **Fase 2:** Autenticação mobile (Google OAuth)
- **Fase 4:** Vínculos direcionais e convites
- **Fase 5:** Mapa com localização em tempo real

Consulte `docs/Arquitetura.md` (ADR-004) para detalhes sobre a decisão de usar React Native + Expo com EAS Build para captura de localização em segundo plano.

## Estrutura esperada (a implementar)

Quando implementado, o app seguirá:

```
mobile/
├── app/                    # Expo Router (file-based routing)
├── components/             # Componentes reutilizáveis
├── lib/                    # Utilitários e business logic
├── constants/              # Constantes e configuração
└── types/                  # TypeScript types compartilhados
```

## Notas de desenvolvimento

- Build via EAS (cloud) — não requer macOS local para iOS.
- Necessário: conta Apple Developer Program (~US$99/ano) e Google Play Developer (~US$25).
- Validação real requer dispositivos físicos iOS e Android (emulador/simulador não reproduz background location).
- Ver ADR-004 em `docs/Arquitetura.md` para riscos e justificativa.

## Referências

- Documentação do projeto: consulte `../CLAUDE.md` e `../docs/`
- Expo: https://expo.dev
- React Native: https://reactnative.dev
