# Cuidaí — aplicativo (Expo / React Native)

Versão em aplicativo do protótipo `codigo/`, com as mesmas 11 áreas e a mesma paleta de cores do site.

## Testar no computador (navegador)

```bash
npm install
npx expo start --web
```

Abre em http://localhost:8081. Para ver no formato de celular, pressione F12 no Chrome e depois Ctrl+Shift+M. No navegador, os anexos ficam limitados a 2 MB e os lembretes não disparam: a tela Alertas mostra só o que seria agendado.

## Testar no celular, Android ou iPhone (sem instalar Android Studio)

1. Instale o **Expo Go** no celular (Play Store ou App Store). Ele precisa aceitar o **SDK 58**.
2. No computador, dentro desta pasta:
   ```bash
   npm install
   npx expo start
   ```
3. Leia o QR code com o Expo Go (Android) ou com a câmera (iPhone). O celular e o computador precisam estar na mesma rede Wi-Fi. Se a rede bloquear, use `npx expo start --tunnel`.

## Gerar o APK para instalar sem o Expo Go

O APK é compilado na nuvem pelo EAS e exige uma conta Expo gratuita:

```bash
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

O perfil `preview` do `eas.json` já está configurado para gerar um `.apk` instalável. Ao final, o EAS mostra um link e um QR code para baixar o arquivo.

## O que muda em relação ao site

| Área | No app |
| --- | --- |
| Navegação | 5 abas: Início, Compromissos, Rotina, Medicamentos e Mais. Calendário, Família, Pessoas cuidadas, Documentos, Alertas, Histórico e O projeto ficam em **Mais**. |
| Pessoa cuidada | Filtro em chips no topo das telas. |
| Visualizar como | Fica em **Mais**, para simular outro familiar. |
| Anexos | **Tirar foto**, **PDF ou arquivo** ou **Galeria**. Os arquivos são copiados para a pasta do app. |
| Lembretes | **Notificações locais agendadas que chegam com o app fechado**: doses pendentes dos próximos 7 dias e compromissos (1 dia e 1 hora antes). |
| Calendário | Grade mensal com pontos por status; ao tocar no dia, aparecem os compromissos. |
| Compartilhar | Copiar resumo, abrir o WhatsApp e exportar `.ics` pelo menu de compartilhamento. |

As regras de negócio (aceite, recusa, substituição, conclusão, saldo, doses, filtros) estão em `src/lib/logic.ts`, portadas do `codigo/app.js`.

## Estrutura

```
src/app/            telas (Expo Router)
  (tabs)/           Início, Compromissos, Rotina, Medicamentos, Mais
  compromisso/[id]  detalhe do compromisso
  calendario, familia, pessoas, documentos, alertas, historico, projeto
src/components/     ui.tsx (botões, cards, campos), domain.tsx, sheets.tsx (formulários)
src/lib/            logic.ts (regras), files.ts (anexos), notifications.ts (lembretes)
src/store.tsx       estado global salvo no celular (AsyncStorage)
src/theme.ts        paleta do site
tests/              testes das regras (npm test)
```

## Verificações

```bash
npm test          # 12 testes das regras
npx tsc --noEmit  # tipos
npx expo lint
npx expo-doctor
```

## Limites

- **Use apenas dados fictícios.** Os dados ficam só neste celular: não há login, servidor nem sincronização entre familiares.
- Lembretes são notificações comuns, não alarmes críticos.
- No navegador, os lembretes não disparam e os anexos ficam limitados a 2 MB.
