# Estado de la app — Reporta URP

## Clasificación de datos

| Dato | Dónde vive | Por qué |
|------|-----------|---------|
| Valores y errores de un formulario (React Hook Form) | Local, en la pantalla | Solo los usa esa pantalla y se descartan al enviar |
| Texto, modo (Reportes / Categorías / Personas) y categoría elegida en Buscar | Local (`useState`) | Solo los usa esa pantalla; se pierden al cerrar la app |
| Reportes del feed, con sus likes y reposts | Firestore (`reportes`); en la app, store (Redux, slice `reportes`) | Lo comparten Inicio, Buscar, Detalle, Perfil y Nuevo Reporte. El store es la copia en pantalla y permite los cambios optimistas |
| Guardados del usuario | Firestore (`usuarios/{uid}/guardados`); en la app, `guardados` del store | Son privados de cada cuenta; se cargan junto con el feed |
| Notificaciones recibidas (likes, reposts y comentarios en tus reportes) | Firestore (`usuarios/{uid}/notificaciones`); en la app, store (slice `notificaciones`) | Las comparten la campana de Inicio (contador) y la pantalla Notificaciones |
| Comentarios de un reporte | Firestore (`reportes/{id}/comentarios`); en la app, estado local del Detalle | Solo se ven en el Detalle y se piden al abrirlo |
| Sesión del usuario (`usuario`, `estado`) | Context (`SesionContext`), alimentado por Firebase Auth | La necesitan la navegación y varias pantallas; cambia pocas veces |
| Reportes del usuario guardados en el servidor | Firestore, colección `reportes`; en la app, estado local de `MisReportesScreen` | Es el recurso protegido: se pide al servidor cada vez que se abre la pantalla |

## Sesión (`src/context/SesionContext.js`)

| Valor | Qué es |
|-------|--------|
| `usuario` | `{ id, correo, nombre }` o `null` |
| `estado` | `'cargando'` mientras Firebase restaura la sesión, luego `'sinSesion'` o `'conSesion'` |
| `estaLogueado` | `estado === 'conSesion'` |
| `iniciarSesion(correo, clave)`, `registrar({ nombre, correo, clave })`, `cerrarSesion()` | Vienen de `src/services/auth.js`. No cambian `usuario` ni navegan: el cambio llega por `escucharSesion` |

`useSesion()` lanza un error si se usa fuera de `<SesionProvider>`.

## Forma del store

```js
{
  reportes: {
    items: [
      {
        id,            // número (ejemplos) o id del documento en Firestore
        userId,        // uid del autor; los ejemplos no lo tienen
        author,        // nombre del autor (autorNombre en Firestore)
        username,      // @ + parte del correo antes de la @ (autorHandle)
        avatar,        // URL o iniciales
        creadoEn,      // fecha ISO; los ejemplos traen `time` ya escrito
        text, location, categoria,
        image,         // URL opcional (solo ejemplos)
        comments,      // comentariosCount
        likedBy,       // uids que dieron like
        repostedBy,    // uids que repostearon
        lat, lng,      // opcionales: null si se publicó sin GPS
        ejemplo,       // true en los dos reportes de ejemplo
        likesBase, repostsBase, // contadores de fábrica de los ejemplos
      },
    ],
    otros: [],              // reportes que llegaron por el Perfil o Buscar y no están en el feed
    guardados: [],          // ids (texto) guardados por el usuario de la sesión
    comentariosLocales: {}, // comentarios de los ejemplos, por id
  },
  notificaciones: {
    items: [
      { id, tipo, actorId, actorNombre, actorHandle, reporteId, reporteTitulo, texto, creadoEn, leida },
    ],                      // las últimas 50, de la más nueva a la más antigua
    estado: 'cargando',     // 'cargando' | 'error' | 'listo'
  },
}
```

El contador de likes es `likedBy.length` (más `likesBase` en los ejemplos) y "con like" es `likedBy.includes(uid)`; lo mismo con los reposts. Lo calcula `interaccionesDe(reporte, uid)`.

## Acciones del slice `reportes`

Archivo: `src/store/reportesSlice.js`.

| Acción | Payload | Efecto |
|--------|---------|--------|
| `agregarReporte` | `{ titulo, descripcion, ubicacion, categoria, autor, id?, creadoEn? }` (lo transforma `prepare`) | Agrega arriba del feed el reporte recién creado en Firestore, con listas vacías y 0 comentarios. Quita los ejemplos |
| `feedCargado` | lista de reportes del servicio | Reemplaza `items`. Si llega vacía deja los ejemplos |
| `reportesRecibidos` | lista de reportes del servicio | Actualiza los que ya están y guarda el resto en `otros`, para que like, repost y Detalle funcionen con reportes fuera del feed |
| `alternarLike`, `alternarRepost` | `{ id, uid }` | Agrega o quita el uid de `likedBy` / `repostedBy`. La misma acción sirve para revertir |
| `sumarComentarios` | `{ id, cambio }` | Suma 1 al comentar o resta 1 al revertir |
| `comentarioLocalAgregado` | `{ reporteId, comentario }` | Comentario en un reporte de ejemplo |
| `guardadosCargados` | lista de ids | Reemplaza `guardados` con lo que hay en Firestore |
| `alternarGuardado` | `id` | Agrega o quita el id de `guardados` |
| `eliminarReporte` | `id` | Quita el reporte de `items` después de borrarlo en Firestore |
| `reiniciarReportes` | — | Vuelve al estado inicial. Se usa al cerrar sesión |

También exporta `textoDeReporte({ titulo, descripcion })` e `interaccionesDe(reporte, uid)`.

## Slice `notificaciones`

Archivo: `src/store/notificacionesSlice.js`. Lo maneja `useNotificaciones` (`src/hooks/useNotificaciones.js`).

| Acción | Payload | Efecto |
|--------|---------|--------|
| `notificacionesCargando` | — | De `error` vuelve a `cargando` (Reintentar) |
| `notificacionesCargadas` | lista del servicio | Reemplaza `items` y pasa a `listo` |
| `notificacionesFallaron` | — | Pasa a `error` solo si no había lista; si la había, se conserva |
| `notificacionesMarcadas` | `(ids, leida = true)` | Marca como leídas (o vuelve a no leídas al revertir) |
| `reiniciarReportes` (extraReducer) | — | Vacía la bandeja al cerrar sesión, junto con el slice `reportes` |

Selectores: `selectNotificaciones`, `selectEstadoNotificaciones` y `selectNoLeidas` (memoizado; su largo es el contador de la campana).

## Selectores

| Selector | Devuelve |
|----------|----------|
| `selectReportes` | El arreglo `items` |
| `selectReportePorId(id)` | El reporte con ese `id` o `undefined`. Compara los ids como texto |
| `selectMapaReportes` | `Map` id → reporte con el feed y `otros` (gana el del feed). Memoizado; lo usan el Perfil y Buscar |
| `selectGuardados` | Los ids guardados |
| `selectEstaGuardado(id)` | Si el usuario guardó ese reporte |
| `selectComentariosLocales(id)` | Comentarios de un reporte de ejemplo |

## Acciones optimistas

`useAccionesReporte` (`src/hooks/useAccionesReporte.js`) despacha el cambio al instante y luego llama al servicio (`marcarLike`, `marcarRepost`, `marcarGuardado`). Si Firestore falla, vuelve a despachar la misma acción para dejarlo como estaba y muestra un aviso. En los reportes de ejemplo no llama al servicio. Los comentarios siguen la misma idea en el Detalle: el comentario aparece con un id temporal y se retira si `crearComentario` falla.

Notificaciones: cuando Firestore confirma un like o repost activado, `useAccionesReporte` crea la notificación en la bandeja del autor; al desactivarlo la borra. Al confirmarse un comentario, el Detalle llama a `notificarComentario`. Es de mejor esfuerzo: corre fuera del `try`, nunca en acciones propias ni en reportes de ejemplo, y si falla se ignora en silencio sin revertir nada. Marcar como leída también es optimista (en silencio); "Marcar todas" avisa si falla.

## Uso

- `App.js` envuelve todo con `<Provider store={store}>` y `<SesionProvider>`.
- `InicioScreen` carga el feed y los guardados (`getFeedReportes`, `getGuardados`) y despacha `feedCargado` y `guardadosCargados`. El feed es uno solo, sin selector "Para ti / Siguiendo".
- `BuscarScreen` pide `getFeedReportes(100)` al montarse (y al deslizar hacia abajo para refrescar), despacha `reportesRecibidos` y guarda solo los ids; los resultados salen de `selectMapaReportes` y se filtran en el cliente con `src/utils/busqueda.js`. Así un like dado desde Buscar se ve también en el feed y en el Detalle.
- `AccionesReporte` (`src/components/AccionesReporte.js`) es la fila de comentar, repost, like, guardar y compartir; la usan el feed, el Detalle y el Perfil. Al activar like (rebote), repost (giro) o guardar (salto) el icono hace una micro-animación con `Animated` y driver nativo (`src/hooks/useAnimacionIcono.js`); se dispara solo desde la pulsación, nunca por cambios del store (carga, recarga o revert de una acción que falló), y si el estado vuelve a inactivo la animación se corta.
- `DetalleReporteScreen` lee con `selectReportePorId(id)`, carga los comentarios con `getComentarios` y, si el reporte es tuyo, ofrece Eliminar.
- `PerfilScreen` y `PerfilUsuarioScreen` usan `usePestanasPerfil(uid, activa)` (`src/hooks/usePestanasPerfil.js`) y los componentes de `src/components/perfil/` (cabecera, pestañas, estado vacío y tarjeta). El hook carga la pestaña activa (`getReportesDe`, `getRepostsDe`, `getLikesDe` o `getReportesGuardados`) al enfocar la pantalla o cambiar de pestaña, despacha `reportesRecibidos` y guarda solo los ids en `useState`. Los reportes salen de `selectMapaReportes` y se filtran al instante: si quitas un like desde la pestaña Likes, desaparece sin recargar.
- `NuevoReporteScreen` llama a `crearReporte` en Firestore y, si sale bien, despacha `agregarReporte`.
- `MisReportesScreen` no usa el store: guarda en `useState` lo que devuelve `getMisReportes()` y su estado (`'cargando' | 'error' | 'listo'`).
- `InicioScreen` también recarga las notificaciones cada vez que se enfoca (`useFocusEffect`); `CampanaNotificaciones` (`src/components/CampanaNotificaciones.js`), en el header, solo lee `selectNoLeidas`.
- `NotificacionesScreen` recarga al enfocarse y con pull-to-refresh. Al tocar una notificación la marca como leída, trae el reporte con `getReporte(id)`, lo despacha con `reportesRecibidos` (el Detalle lee del store) y apila la ruta `Reporte`.
- `useCerrarSesion` (`src/hooks/useCerrarSesion.js`) llama a `cerrarSesion()` y luego despacha `reiniciarReportes()`, que vacía los slices `reportes` y `notificaciones`, para que la siguiente cuenta no vea nada de la anterior.
