# Autenticación — Reporta URP

## Servicio elegido: Firebase Authentication (correo y contraseña)

- Tiene plan gratuito (Spark), que nos alcanza de sobra para el curso.
- Viene con Firestore: guardamos los reportes ahí y las reglas filtran por usuario, sin tener que montar un backend propio.
- El SDK de JavaScript funciona en Expo Go sin código nativo y renueva el token solo cuando vence.

## Archivos

| Archivo | Qué hace |
|---------|----------|
| `src/lib/firebase.js` | Inicializa Firebase con las variables `EXPO_PUBLIC_FIREBASE_*` del `.env`. Exporta `auth` (con persistencia en AsyncStorage) y `db` (Firestore). Si el app ya estaba inicializado por la recarga en caliente, reutiliza la instancia para evitar `auth/already-initialized` |
| `src/services/auth.js` | Único archivo de servicios que importa `firebase/auth` (además de la inicialización en `src/lib/firebase.js`). Expone `registrar`, `iniciarSesion`, `cerrarSesion`, `escucharSesion`, `obtenerToken` y `mensajeDeAuth` |
| `src/services/reportes.js` | `getMisReportes()` y `crearReporte()` contra la colección `reportes` de Firestore |
| `src/context/SesionContext.js` | Guarda `usuario` y `estado` (`'cargando' \| 'sinSesion' \| 'conSesion'`). Lo actualiza solo el listener de `escucharSesion` |
| `src/hooks/useCerrarSesion.js` | Cierra la sesión y reinicia el slice `reportes` del store |
| `src/schemas/authSchema.js` | `loginSchema` y `registroSchema` (Zod) |
| `src/screens/LoginScreen.js`, `src/screens/RegistroScreen.js` | Formularios con React Hook Form + Zod |
| `src/screens/MisReportesScreen.js` | El recurso protegido: reportes del usuario pedidos al servidor |
| `.env.example` | Nombres de las variables con valores falsos. El `.env` real está en `.gitignore` |

El servicio convierte el usuario de Firebase al modelo de la app: `{ id: uid, correo: email, nombre: displayName ?? parte del correo antes de la @ }`.

## Flujos

| Flujo | Qué pasa |
|-------|----------|
| Registro | `createUserWithEmailAndPassword` crea la cuenta y deja la sesión iniciada. Luego `updateProfile` guarda el nombre en `displayName`. `updateProfile` no dispara `onAuthStateChanged` y solo avisa a `onIdTokenChanged` si el servidor devuelve un token nuevo, así que forzamos `getIdToken(true)`: eso siempre dispara `onIdTokenChanged` y la sesión recibe el usuario ya con su nombre. Por un instante la sesión puede mostrar la parte del correo antes de la @ hasta que llega el nombre |
| Login | `signInWithEmailAndPassword`. La pantalla no navega: el listener de sesión recibe el usuario, `estado` pasa a `'conSesion'` y la navegación cambia sola |
| Restaurar sesión | Al abrir la app `estado` empieza en `'cargando'` y se ve un splash. El SDK lee la sesión guardada en AsyncStorage y `onIdTokenChanged` avisa con el usuario (entra directo a la app) o con `null` (va a Login) |
| Logout | Perfil pide confirmación y llama a `useCerrarSesion`: `signOut` borra la sesión guardada, el listener avisa con `null` y después se reinicia el store para que la siguiente cuenta no vea los reportes de la anterior |

Validaciones de los formularios: el correo se limpia de espacios y se pasa a minúsculas antes de validarlo; la contraseña de registro pide mínimo 8 caracteres (Firebase pide 6); el nombre, mínimo 2. "Las contraseñas no coinciden" usa la opción `when` del `refine` de Zod 4, para que se marque aunque el nombre o el correo todavía tengan errores.

Para los errores de login usamos un solo mensaje, "Correo o contraseña incorrectos", tanto si el correo no existe como si la clave está mal (`auth/invalid-credential`, `auth/user-not-found`, `auth/wrong-password`). Así nadie puede averiguar qué correos están registrados. El mensaje sale debajo del formulario (`errors.root`).

## Dónde se guardan los tokens

En clase vimos guardar el token en **SecureStore** (Keychain en iOS, Keystore en Android), que está cifrado. Firebase JS no funciona así: en React Native guarda el ID token y el refresh token en **AsyncStorage** a través de `getReactNativePersistence(AsyncStorage)`, y nosotros no manejamos el token a mano.

Riesgo: AsyncStorage no está cifrado. Si alguien extrae un backup del teléfono o tiene un dispositivo rooteado, podría leer el refresh token y usar la cuenta.

Cómo se mitiga:

- El ID token dura una hora; lo que se puede robar con valor a largo plazo es el refresh token.
- El refresh token se puede revocar desde Firebase (por ejemplo al cambiar la contraseña o con el Admin SDK en un servidor), y deja de servir.
- Las reglas de Firestore validan el token en cada lectura y escritura, así que la app no confía en datos guardados en el teléfono.
- Mejora futura: escribir un adaptador de persistencia sobre SecureStore y pasarlo a `getReactNativePersistence`. Hay que tener en cuenta que las claves de SecureStore solo aceptan letras, números, `.`, `-` y `_` (las de Firebase llevan `:` y corchetes, así que habría que transformarlas), y que cada valor tiene un límite de 2 KB, que el usuario serializado de Firebase puede superar.

## Recurso protegido

Los reportes de cada usuario viven en la colección `reportes` de Firestore. Cada documento guarda `{ userId, texto, ubicacion, categoria, creadoEn }`, con `creadoEn` como string ISO. Las reglas solo dejan leer, editar o borrar un reporte a su dueño, y solo dejan crear reportes con el `uid` propio:

```
match /reportes/{id} {
  allow read, update, delete: if request.auth != null && resource.data.userId == request.auth.uid;
  allow create: if request.auth != null && request.resource.data.userId == request.auth.uid;
}
```

- **Mis reportes** (desde Perfil) llama a `getMisReportes()`, que consulta `where('userId', '==', uid)`. No usamos `orderBy` porque junto con el `where` pediría un índice compuesto; ordenamos por `creadoEn` en el cliente. Si otra cuenta intentara leer esos reportes, Firestore rechaza la consulta. La pantalla tiene cuatro estados: cargando, error con Reintentar, vacío ("Aún no publicaste reportes") y la lista.
- **Nuevo Reporte** primero llama a `crearReporte()` (guarda con `userId = auth.currentUser.uid`) y solo si sale bien agrega el reporte al store, con el mismo id del documento. Si falla, muestra el error y conserva lo escrito.

Lo probamos con dos cuentas: lo que publica la cuenta A no aparece en Mis reportes de la cuenta B.

## Limitaciones que conocemos

- **El feed es local.** Inicio muestra el store de Redux: los dos reportes de ejemplo más lo que publicaste en esta sesión. No se carga de Firestore, así que al reabrir la app tus reportes ya no están en el feed (sí en Mis reportes), y nunca se ven los de otras cuentas, porque las reglas solo dejan leer los propios.
- **"Eliminar" en el Detalle no borra en Firestore.** Solo quita el reporte del store; en el servidor sigue existiendo y vuelve a aparecer en Mis reportes. Las reglas ya permiten `delete` al dueño, faltaría llamar a `deleteDoc` desde un servicio.
- **Los tokens van en AsyncStorage**, sin cifrar (ver la sección de arriba).
- Mis reportes no abre el Detalle, porque el Detalle lee del store y un reporte de otra sesión no está ahí.
- Si se publica sin internet, `addDoc` no responde hasta que vuelve la conexión, así que el botón se queda en "Publicando..." en vez de mostrar el error.
