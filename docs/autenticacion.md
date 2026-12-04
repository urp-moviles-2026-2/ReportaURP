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
| `src/services/reportes.js` | `getFeedReportes(limite?)`, `getReporte(id)`, `getReportesDe(userId)`, `getMisReportes()`, `crearReporte()` y el resto de operaciones contra la colección `reportes` de Firestore |
| `src/services/notificaciones.js` | Único archivo que toca `usuarios/{uid}/notificaciones`: `crearNotificacion`, `borrarNotificacion`, `getNotificaciones`, `marcarLeida` y `marcarTodasLeidas` |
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

## Recurso protegido y reglas de Firestore

Cada reporte es un documento de la colección `reportes`:

`{ userId, texto, ubicacion, categoria, creadoEn, autorNombre, autorHandle, likedBy, repostedBy, comentariosCount, lat?, lng? }`

`lat` y `lng` son **opcionales**: solo existen si el autor tocó "Usar mi ubicación" al publicar (ver la sección de ubicación abajo). `creadoEn` es un string ISO. `autorNombre` y `autorHandle` salen del usuario de la sesión al publicar (`handleDe` del correo); `likedBy` y `repostedBy` son listas de uids y empiezan vacías, igual que `comentariosCount` en 0. Los reportes creados antes de este cambio no tienen esos campos: el servicio los completa con valores por defecto ("Usuario URP", listas vacías, 0) para que se vean sin romper.

### Por qué cambiaron las reglas

Hasta el LAB-06 las reglas solo dejaban leer los reportes propios. Con eso el feed tenía que ser local y nunca se veía lo que publicaban otras cuentas, que es justamente la idea de la app (un feed del campus al estilo de X). Ahora:

- Cualquier usuario con sesión puede **leer** toda la colección `reportes`. Sin sesión no se lee nada.
- Solo se **crean** reportes con el `uid` propio en `userId`.
- Solo el **dueño** puede **borrar** su reporte.
- Otro usuario solo puede **modificar** `likedBy`, `repostedBy` y `comentariosCount` (para likes, reposts y el contador de comentarios). No puede tocar el texto, la ubicación ni el autor.
- Los comentarios van en la subcolección `reportes/{id}/comentarios`.
- Los guardados son privados de cada usuario: `usuarios/{uid}/guardados/{reporteId}`.
- Las notificaciones van en `usuarios/{dueño}/notificaciones/{id}`. Su regla ya está publicada en la consola; la app no la cambia.

Las reglas se editan en la consola de Firebase; la app no las cambia.

### Cómo las usa la app

- **Feed (Inicio)** llama a `getFeedReportes()`: `orderBy('creadoEn', 'desc')` y `limit(30)`, sin `where`. Tiene cuatro estados: cargando, error con Reintentar, vacío y la lista, más deslizar hacia abajo para actualizar. Si la colección está vacía se muestran los dos reportes de ejemplo con un aviso; desaparecen al publicar el primero. Si falla una actualización con el feed ya en pantalla, se conserva lo que había y se avisa.
- **Mis reportes** (desde Perfil) llama a `getMisReportes()`, que es `getReportesDe(uid)` con el usuario de la sesión. No usamos `orderBy` porque junto con el `where` pediría un índice compuesto; ordenamos por `creadoEn` en el cliente. Cuatro estados: cargando, error con Reintentar, vacío ("Aún no publicaste reportes") y la lista.
- **Perfil de otro usuario** (`PerfilUsuario`): solo Reportes (`getReportesDe(uid)`) y Reposts (`getRepostsDe(uid)`), que las reglas ya dejan leer a cualquiera con sesión. Likes y Guardados no se muestran: los likes son técnicamente legibles en `likedBy`, pero en la app se tratan como privados, y los guardados las reglas solo los dejan leer a su dueño. Los autores de ejemplo no consultan Firestore.
- **Perfil**: la pestaña Reportes usa `getReportesDe(uid)`; Reposts y Likes usan `getRepostsDe(uid)` y `getLikesDe(uid)` (`where` con `array-contains` sobre `repostedBy` / `likedBy`, sin `orderBy` para no pedir índice compuesto, ordenados en el cliente); Guardados lee los ids con `getGuardados()` y trae cada reporte con `getDoc`, omitiendo los que ya se borraron.
- **Editar perfil** cambia el nombre con `actualizarNombre` de `src/services/auth.js` (`updateProfile` y `getIdToken(true)`, igual que en el registro). Los reportes y comentarios ya publicados conservan el nombre con el que se crearon, porque `autorNombre` se copia al publicar.
- **Like y repost**: `marcarLike` / `marcarRepost` hacen `updateDoc` con `arrayUnion(uid)` o `arrayRemove(uid)` sobre `likedBy` / `repostedBy`, así dos cuentas pueden marcar a la vez sin pisarse.
- **Comentarios**: `crearComentario` escribe `reportes/{id}/comentarios/{nuevo}` (`userId, autorNombre, autorHandle, texto, creadoEn`) y `comentariosCount: increment(1)` en un mismo `writeBatch`: o entran los dos o ninguno. `getComentarios` los lista por `creadoEn` ascendente.
- **Guardados**: `marcarGuardado` hace `setDoc` o `deleteDoc` en `usuarios/{uid}/guardados/{reporteId}`; `getGuardados` lee los ids al cargar el feed. Otra cuenta no puede leerlos.
- Todas son optimistas: la pantalla cambia al instante y se revierte con un aviso si Firestore las rechaza.
- **Notificaciones** (`src/services/notificaciones.js`): documento `{ tipo: 'like' | 'repost' | 'comentario', actorId, actorNombre, actorHandle, reporteId, reporteTitulo, texto?, creadoEn, leida: false }` en la bandeja del autor del reporte. `texto` solo en comentarios (primeros 80 caracteres). Like y repost usan el id fijo `${tipo}_${actorId}_${reporteId}` con `setDoc`, así alternar no duplica y quitar el like borra ese documento (`deleteDoc`); los comentarios usan id automático (`addDoc`). Se escriben después de que Firestore confirma la acción, nunca por acciones propias ni en reportes de ejemplo, y si fallan se ignoran sin revertir la acción. `getNotificaciones` trae las últimas 50 con `orderBy('creadoEn', 'desc')`; `marcarLeida` hace `updateDoc({ leida: true })` y `marcarTodasLeidas` un `writeBatch` con las no leídas en pantalla.
- **Eliminar**: el menú de tres puntos (en el header del Detalle y en cada tarjeta del feed) solo aparece en los reportes del usuario de la sesión. Pide confirmación y llama a `borrarReporte(id)` (`deleteDoc`); solo si Firestore lo acepta se quita del store. Si otra cuenta lo intentara, las reglas lo rechazan igual.
- **Nuevo Reporte** primero llama a `crearReporte()` (guarda con `userId = auth.currentUser.uid` y los datos del autor) y solo si sale bien agrega el reporte al store, con el mismo id del documento, así aparece arriba del feed sin recargar. Si falla, muestra el error y conserva lo escrito.

Lo probamos con dos cuentas: lo que publica la cuenta A aparece en el feed de la cuenta B al actualizar, pero no en Mis reportes de B.

## Ubicación con GPS (opcional)

- Se usa `expo-location`, incluido en Expo Go. En `app.json` su plugin trae el mensaje de permiso: "Reporta URP usa tu ubicación para indicar dónde ocurre la incidencia".
- La app **no pide la ubicación al abrir**: el permiso en primer plano se pide solo cuando el usuario toca "Usar mi ubicación" en Nuevo reporte (`src/hooks/useUbicacionActual.js`).
- Con permiso: `getCurrentPositionAsync` con precisión `Balanced` (máximo 15 s de espera) y `reverseGeocodeAsync` para escribir la dirección en el campo Ubicación; si no hay dirección se escribe "Ubicación actual". Las coordenadas se guardan como `lat` y `lng` en el reporte.
- Sin permiso o si falla el GPS: aviso breve y el campo se escribe a mano. Publicar nunca depende del GPS.
- Si el usuario cambia a mano el texto que puso el GPS, `lat` y `lng` se descartan, porque ya no corresponden al texto.
- El Detalle muestra "Ver en mapa" solo si el reporte tiene coordenadas; abre `https://www.google.com/maps/search/?api=1&query=lat,lng` con `Linking.openURL`. Los reportes viejos y los de ejemplo no tienen coordenadas y no muestran nada.

## Limitaciones que conocemos

- **Los contadores se actualizan al recargar.** Si otra cuenta da like o comenta mientras miras el feed, lo ves al deslizar para actualizar o al reabrir el Detalle; no hay escucha en tiempo real.
- **Las acciones de los reportes de ejemplo son locales**: no existen en Firestore y se reinician al cerrar sesión.
- **El feed trae los últimos 30 reportes**, sin paginación.
- **Las notificaciones no son en tiempo real**: la campana se actualiza al enfocar Inicio y la lista al abrirla o deslizar para actualizar. Tampoco son push: fuera de la app no llega nada.
- **Cualquier usuario con sesión puede escribir notificaciones en la bandeja de otro.** Es necesario porque quien da el like, repostea o comenta es otra cuenta, y la app escribe directo en Firestore sin backend. Una cuenta malintencionada podría llenar una bandeja ajena con notificaciones falsas o engañosas (por ejemplo con otro `actorNombre`). Para cerrarlo del todo habría que crear las notificaciones desde un backend (por ejemplo Cloud Functions que reaccionen al like o al comentario) en vez de desde la app.
- **El contador cuenta solo las no leídas entre las últimas 50**.
- Like y quitar el like muy rápido lanza dos escrituras de notificación (crear y borrar) que pueden llegar en desorden y dejar una notificación de un like que ya no existe.
- **Los tokens van en AsyncStorage**, sin cifrar (ver la sección de arriba).
- Mis reportes no abre el Detalle, porque el Detalle lee del store y un reporte de otra sesión no está ahí.
- Si se publica sin internet, `addDoc` no responde hasta que vuelve la conexión, así que el botón se queda en "Publicando..." en vez de mostrar el error.
