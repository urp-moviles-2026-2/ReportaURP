# Reporta URP

App móvil (Expo SDK 57, React Native) para reportar incidencias del campus de la Universidad Ricardo Palma: luminarias, agua, equipos y otros. Feed compartido al estilo de X, pestañas principales que se cambian deslizando, buscador de reportes, categorías y personas, perfil con pestañas, ubicación opcional con GPS y un asistente con IA (Firebase AI Logic). Los datos viven en Firebase Authentication y Firestore.

La documentación técnica está en [docs/](docs/).

## Variables de entorno

La app lee estas variables (ver `.env.example`, que solo tiene valores de ejemplo):

| Variable | Para qué |
|----------|----------|
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Configuración de la app web de Firebase |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Configuración de la app web de Firebase |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Configuración de la app web de Firebase |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | Configuración de la app web de Firebase |
| `EXPO_PUBLIC_GEMINI_MODEL` | Modelo que usa el asistente (no es una clave) |

En desarrollo se copian a un `.env` local, que está en `.gitignore` y nunca se sube al repositorio. No hay ninguna clave del modelo de IA en la app.

## Build con EAS

La configuración está en `app.json` (nombre "Reporta URP", slug `reporta-urp`, paquete Android `pe.edu.urp.reportaurp`) y en `eas.json`:

| Perfil | Para qué | Resultado |
|--------|----------|-----------|
| `development` | Development build, distribución interna. Antes de usarlo hay que instalar `expo-dev-client` (`npx expo install expo-dev-client`); para la demo basta `preview` | Instalable para desarrollo |
| `preview` | Distribución interna para probar en teléfonos | APK |
| `production` | Publicación en tienda | AAB (app bundle) |

`cli.appVersionSource` es `remote`: EAS guarda y sube el `versionCode` de Android en cada build de producción (`autoIncrement`), así que no hay que editarlo a mano.

### Variables en EAS

El `.env` no se sube, así que el build en la nube no lo ve. Las variables `EXPO_PUBLIC_*` se cargan en EAS para cada entorno que usan los perfiles (`development`, `preview`, `production`), desde el panel del proyecto en expo.dev o con la CLI:

```bash
npx eas-cli@latest env:set --name EXPO_PUBLIC_FIREBASE_API_KEY --value "<valor>" --environment preview --visibility plaintext
```

Se repite para cada variable de la tabla de arriba y para cada entorno que se vaya a construir. Las `EXPO_PUBLIC_*` terminan dentro de la app, así que se consideran públicas: no se usa la visibilidad "secret" para ellas. La seguridad de los datos la dan las reglas de Firestore, no el secreto de estas variables. Para revisar lo cargado:

```bash
npx eas-cli@latest env:list --environment preview
```

### Comandos

```bash
npx eas-cli@latest login
npx eas-cli@latest init                                   # vincula el proyecto y agrega extra.eas.projectId a app.json
npx eas-cli@latest build --platform android --profile preview      # APK para instalar
npx eas-cli@latest build --platform android --profile production   # AAB para la tienda
```

Al terminar, EAS muestra el enlace del build en expo.dev para descargar el APK o instalarlo con el código QR.
