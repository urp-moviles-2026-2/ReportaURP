# Autenticación — Reporta URP

## Servicio elegido: Firebase Authentication (correo y contraseña)

- Tiene plan gratuito (Spark), que nos alcanza de sobra para el curso.
- Viene con Firestore: guardamos los reportes ahí y las reglas filtran por usuario, sin tener que montar un backend propio.
- El SDK de JavaScript funciona en Expo Go sin código nativo y renueva el token solo cuando vence.

## Archivos

| Archivo | Qué hace |
|---------|----------|
| `src/lib/firebase.js` | Inicializa Firebase con las variables `EXPO_PUBLIC_FIREBASE_*` del `.env`. Exporta `auth` (con persistencia en AsyncStorage) y `db` (Firestore). Si el app ya estaba inicializado por la recarga en caliente, reutiliza la instancia para evitar `auth/already-initialized` |
| `src/services/auth.js` | Único archivo de la app que importa funciones de `firebase/auth`. Expone `registrar`, `iniciarSesion`, `cerrarSesion`, `escucharSesion`, `obtenerToken` y `mensajeDeAuth` |
| `.env.example` | Nombres de las variables con valores falsos. El `.env` real está en `.gitignore` |

El servicio convierte el usuario de Firebase al modelo de la app: `{ id: uid, correo: email, nombre: displayName ?? parte del correo antes de la @ }`.

## Flujos

| Flujo | Qué pasa |
|-------|----------|
| Registro | `createUserWithEmailAndPassword` crea la cuenta y deja la sesión iniciada. Luego `updateProfile` guarda el nombre en `displayName`. `updateProfile` no dispara `onAuthStateChanged` y solo avisa a `onIdTokenChanged` si el servidor devuelve un token nuevo, así que forzamos `getIdToken(true)`: eso siempre dispara `onIdTokenChanged` y la sesión recibe el usuario ya con su nombre. Por un instante la sesión puede mostrar la parte del correo antes de la @ hasta que llega el nombre |
| Login | `signInWithEmailAndPassword`. La pantalla no navega: el listener de sesión recibe el usuario y la navegación cambia sola |
| Restaurar sesión | Al abrir la app el SDK lee la sesión guardada en AsyncStorage y `onIdTokenChanged` avisa con el usuario o con `null`. Mientras tanto se muestra un splash |
| Logout | `signOut` borra la sesión guardada y el listener avisa con `null`. Además limpiamos los datos del usuario que quedaron en el store |

Para los errores usamos un solo mensaje, "Correo o contraseña incorrectos", tanto si el correo no existe como si la clave está mal (`auth/invalid-credential`, `auth/user-not-found`, `auth/wrong-password`). Así nadie puede averiguar qué correos están registrados.

## Dónde se guardan los tokens

En clase vimos guardar el token en **SecureStore** (Keychain en iOS, Keystore en Android), que está cifrado. Firebase JS no funciona así: en React Native guarda el ID token y el refresh token en **AsyncStorage** a través de `getReactNativePersistence(AsyncStorage)`, y nosotros no manejamos el token a mano.

Riesgo: AsyncStorage no está cifrado. Si alguien extrae un backup del teléfono o tiene un dispositivo rooteado, podría leer el refresh token y usar la cuenta.

Cómo se mitiga:

- El ID token dura una hora; lo que se puede robar con valor a largo plazo es el refresh token.
- El refresh token se puede revocar desde Firebase (por ejemplo al cambiar la contraseña o con el Admin SDK en un servidor), y deja de servir.
- Las reglas de Firestore validan el token en cada lectura y escritura, así que la app no confía en datos guardados en el teléfono.
- Mejora futura: escribir un adaptador de persistencia sobre SecureStore y pasarlo a `getReactNativePersistence`. Hay que tener en cuenta que las claves de SecureStore solo aceptan letras, números, `.`, `-` y `_` (las de Firebase llevan `:`, así que habría que transformarlas), y que cada valor tiene un límite de 2 KB, que el usuario serializado de Firebase puede superar.

## Recurso protegido

Los reportes de cada usuario viven en la colección `reportes` de Firestore, y cada documento lleva el `userId` de quien lo creó. Las reglas solo dejan leer, editar o borrar un reporte a su dueño, y solo dejan crear reportes con el `uid` propio:

```
match /reportes/{id} {
  allow read, update, delete: if request.auth != null && resource.data.userId == request.auth.uid;
  allow create: if request.auth != null && request.resource.data.userId == request.auth.uid;
}
```

La pantalla **Mis reportes** pide al servidor solo los reportes con `userId` igual al usuario de la sesión. Si otra cuenta intentara leerlos, Firestore rechaza la consulta.
