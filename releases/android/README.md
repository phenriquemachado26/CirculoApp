# Builds Android (APK) — distribuição via WhatsApp

Decisão (2026-12-26): Fase 6 fica restrita a Android nesta etapa — sem
submissão à Google Play Store nem à Apple App Store. Os APKs gerados pelo
EAS Build são distribuídos direto pelo WhatsApp (ou outro canal manual) para
um grupo de usuários reais de teste.

## Convenção de pastas

```text
releases/android/
├── V01.0/
│   ├── CirculoApp-V01.0.apk
│   └── README.txt
├── V01.1/
│   ├── CirculoApp-V01.1.apk
│   └── README.txt
└── V02.0/
    ├── CirculoApp-V02.0.apk
    └── README.txt
```

- Uma pasta por versão: `V<major 2 dígitos>.<minor>` (ex.: `V01.0`, `V01.1`,
  `V02.0`). Major sobe em mudança grande de funcionalidade; minor sobe em
  correção/ajuste pontual sobre a mesma major.
- Cada pasta contém o `.apk` daquela versão e um `README.txt` em linguagem
  simples (não técnica) com o que mudou — pensado para o usuário de teste
  ler antes de instalar, não para registro de regra de negócio (isso
  continua em `docs/RegrasNegocio.md`/`docs/Progresso.md`).

## Por que o `.apk` não entra no Git

Arquivo binário grande, versão após versão, infla o histórico do
repositório permanentemente (diferente de código-fonte, que comprime bem).
`releases/**/*.apk` está no `.gitignore` por isso — só a estrutura de pastas
e os `README.txt` ficam versionados. O `.apk` de cada versão fica guardado
localmente (ou subido para um link compartilhável — Google Drive, etc.) e
distribuído direto pelo WhatsApp; o `README.txt` serve de changelog mesmo
sem o binário estar no Git.

## Como gerar um novo build

```bash
cd mobile
eas build --platform android --profile preview
```

(perfil `preview` do EAS gera um `.apk` instalável direto, em vez do
`.aab` exigido pela Play Store — ver `eas.json` quando existir). Baixar o
`.apk` do link que o EAS Build fornece ao final, colocar na pasta da
versão correspondente junto do `README.txt`.

## Atualizar sem desinstalar a versão anterior (importante)

Decisão (2026-12-26): quem já tem uma versão instalada deve conseguir
clicar no link do `.apk` novo e atualizar por cima, sem precisar
desinstalar a anterior primeiro. O Android só permite isso se **todas**
estas três condições se mantiverem iguais entre uma versão e a próxima:

1. **Mesmo nome de pacote** (`applicationId`/`package`) — já fixo em
   `mobile/app.json` como `com.circuloapp.mobile`. Nunca alterar esse valor
   entre versões.
2. **Mesma assinatura (keystore)** em todo build. O EAS gerencia e guarda
   essa chave remotamente por projeto; **nunca rodar `eas credentials` para
   resetar/gerar uma chave Android nova** — isso trocaria a assinatura e
   forçaria todo usuário de teste a desinstalar a versão antiga antes de
   instalar a nova. Deixar o EAS reaproveitar a chave existente a cada
   build (comportamento padrão quando não se mexe em credenciais).
3. **`versionCode` sempre maior que o da build anterior** — o Android
   recusa instalar por cima (`INSTALL_FAILED_VERSION_DOWNGRADE`) se o
   `versionCode` não subir. Usar `"appVersionSource": "remote"` em
   `eas.json` (a criar junto do primeiro build) faz o EAS autoincrementar
   o `versionCode` a cada `eas build`, sem precisar editar isso à mão —
   só `app.json`/`version` (ex.: `0.1.0` → `0.2.0`) precisa refletir o
   nome da pasta de release (`V01.0` → `V01.1` etc.), o `versionCode`
   cuida de si mesmo.

Se as três condições se mantiverem, o link do novo `.apk` compartilhado
pelo WhatsApp atualiza o app in-place no aparelho (mantendo dados locais),
igual a uma atualização vinda da Play Store.
