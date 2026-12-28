# CírculoApp Android

App Expo Router com login Google, perfil, convites/vínculos e mapa de posições.
O compartilhamento usa localização do dispositivo em segundo plano com serviço
foreground Android e notificação persistente. API: configuração `extra.apiUrl`
em `app.json`; backend requer `AUTH_SECRET`, `AUTH_GOOGLE_ID` e, para OAuth
nativo, `AUTH_GOOGLE_ANDROID_ID`.

## Configuração de desenvolvimento

1. Use Node/npm do projeto e instale dependências com `npm install` nesta pasta.
2. Os Client IDs OAuth web e Android já estão configurados em `app.json`.
   O cliente Android usa pacote `com.circuloapp.mobile` e SHA-1 da chave de
   assinatura EAS `EA:3D:46:F0:59:4B:33:85:B8:A2:85:D2:B4:11:28:FC:C1:D6:41:EC`.
3. O backend de produção do CírculoApp já recebeu `AUTH_GOOGLE_ANDROID_ID` na
   Hostinger. Para outro ambiente, cadastre o Client ID Android de `app.json`.
   O Google mantém OAuth restrito a usuários de teste até que o app seja
   publicado; inclua as contas Google usadas nos testes na tela de consentimento.
4. Rode `npm run typecheck` e `npx expo start` para desenvolvimento.

## APK de teste

`eas.json` define `preview` como APK interno. Com conta Expo autenticada e
projeto EAS vinculado, rode `npm run build:android`. O projeto e a assinatura
Android gerenciada pelo EAS já estão provisionados; mantenha essa mesma chave
entre versões para permitir atualização sem desinstalar. APK final fica em
`releases/android/V01.0.1/` e não deve ser versionado no Git. A versão 1.0.1
corrige o módulo ExpoApplication ausente no APK inicial e foi aberta com sucesso
no moto g(8) power conectado ao computador.

Plano Expo/EAS gratuito inclui até 15 builds Android por mês; não é necessário
Google Play Developer para instalar APK de teste. Cotas e preços podem mudar.

