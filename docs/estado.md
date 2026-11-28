# Estado de la app — Reporta URP

## Clasificación de datos

| Dato | Dónde vive | Por qué |
|------|-----------|---------|
| Valores y errores de un formulario (React Hook Form) | Local, en la pantalla | Solo los usa esa pantalla y se descartan al enviar |
| Pestaña activa "Para ti" / "Siguiendo" en Inicio | Local (`useState`) | Es preferencia visual de una sola pantalla |
| Reportes del feed (incluye likes) | Store (Redux, slice `reportes`) | Lo comparten Inicio, Detalle, Perfil y Nuevo Reporte |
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
        id,            // número (ejemplos) o id del documento en Firestore (nuevos)
        userId,        // uid del autor; los ejemplos no lo tienen
        author,        // nombre del autor
        username,      // @ + parte del correo antes de la @
        avatar,        // URL o iniciales
        time,          // texto relativo, ej. '2 h' o 'ahora'
        text,          // texto que se muestra en el feed
        image,         // URL opcional
        location,      // ubicación del reporte
        comments, reposts, likes,
        liked,
        verified,      // opcional
        // solo en reportes creados desde el formulario:
        creadoEn,      // fecha ISO (string, no Date)
        titulo, descripcion, categoria,
      },
    ],
  },
}
```

El estado inicial trae dos reportes de ejemplo.

## Acciones del slice `reportes`

Archivo: `src/store/reportesSlice.js`.

| Acción | Payload | Efecto |
|--------|---------|--------|
| `agregarReporte` | `{ titulo, descripcion, ubicacion, categoria, autor, id?, creadoEn? }` (lo transforma `prepare`) | Crea el reporte con el `id` y `creadoEn` que devolvió Firestore (o nanoid y la fecha actual si no vienen), `userId`, nombre, @usuario e iniciales de `autor` (el usuario de la sesión), `time` 'ahora', `text` con título y descripción y contadores en 0. Lo agrega al inicio de `items` |
| `alternarLike` | `id` | Invierte `liked` del reporte y suma o resta 1 a `likes` |
| `eliminarReporte` | `id` | Quita el reporte de `items` (solo en el store, no en Firestore) |
| `reiniciarReportes` | — | Vuelve al estado inicial con los dos ejemplos. Se usa al cerrar sesión |

También exporta `textoDeReporte({ titulo, descripcion })`, que arma el texto del feed. Nuevo Reporte la usa para guardar el mismo texto en Firestore.

## Selectores

| Selector | Devuelve |
|----------|----------|
| `selectReportes` | El arreglo `items` |
| `selectReportePorId(id)` | El reporte con ese `id` o `undefined`. Compara los ids como texto, porque pueden ser número (ejemplos) o string |
| `selectReportesDe(userId)` | Los reportes del store con ese `userId`, por ejemplo `useSelector(selectReportesDe(usuario?.id))`. Está memoizado para no crear un arreglo nuevo en cada render |

## Uso

- `App.js` envuelve todo con `<Provider store={store}>` y `<SesionProvider>`.
- `InicioScreen` lee con `useSelector(selectReportes)` y despacha `alternarLike`.
- `DetalleReporteScreen` lee con `selectReportePorId(id)`, despacha `alternarLike` y, si `reporte.userId` es el del usuario de la sesión, `eliminarReporte`.
- `PerfilScreen` lee con `selectReportesDe(usuario?.id)` (lo publicado en esta sesión) y despacha `alternarLike`.
- `NuevoReporteScreen` llama a `crearReporte` en Firestore y, si sale bien, despacha `agregarReporte`.
- `MisReportesScreen` no usa el store: guarda en `useState` lo que devuelve `getMisReportes()` y su estado (`'cargando' | 'error' | 'listo'`).
- `useCerrarSesion` (`src/hooks/useCerrarSesion.js`) llama a `cerrarSesion()` y luego despacha `reiniciarReportes()`, para que la siguiente cuenta no vea nada de la anterior.
