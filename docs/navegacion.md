# Mapa de navegación — Reporta URP

## Árbol de navigators

Raiz (splash mientras `estado === 'cargando'`)
└── RootStack
    ├── Main (Tabs, material top tabs con la barra abajo) ← solo con sesión
    │   ├── InicioTab (Stack)
    │   │   ├── Inicio          ← lista de reportes del campus
    │   │   └── DetalleReporte  ← params: { id, enfocarComentario? }
    │   ├── BuscarTab
    │   │   └── Buscar
    │   └── PerfilTab
    │       └── Perfil
    ├── NuevoReporte (modal)     ← solo con sesión
    ├── MisReportes              ← solo con sesión, con header
    ├── PerfilUsuario            ← solo con sesión, sin header (volver sobre el banner)
    ├── Notificaciones           ← solo con sesión, con header
    ├── Reporte                  ← solo con sesión; el mismo Detalle, sobre PerfilUsuario
    ├── Chat                     ← solo con sesión
    ├── Login                    ← solo sin sesión
    └── Registro                 ← solo sin sesión

## Tabla de rutas

| Ruta | Navigator | Se llega desde | Params | Qué muestra |
|------|-----------|----------------|--------|-------------|
| Inicio | InicioTab (Stack) | tab Inicio | — | Lista de reportes del campus (store). En el header: campana de notificaciones con el contador de no leídas (oculto si es 0, "9+" desde 10) y el icono del Asistente IA |
| DetalleReporte | InicioTab (Stack) | Inicio, Perfil | { id, enfocarComentario? } | Reporte leído del store por `id`, con sus acciones, sus comentarios y la caja para responder (se enfoca si se llega desde el icono de comentar). Compartir en el header y, si es tuyo, menú de tres puntos con Eliminar. Si no existe, "Este reporte ya no existe" |
| Buscar | BuscarTab | tab Buscar | — | Explorar: busca en los últimos 100 reportes con tres modos (Reportes, Categorías, Personas), contador de resultados y estados cargando, error con Reintentar, sin resultados y lista. Ver "Buscar (Explorar)" abajo |
| Perfil | PerfilTab | tab Perfil | — | Nombre y @usuario de la sesión, Editar perfil (nombre) y Compartir perfil. Sobre el banner: icono del Asistente IA y menú ⋯ con Cerrar sesión. Pestañas Reportes, Reposts, Likes y Guardados leídas de Firestore, que se recargan al enfocar la pantalla |
| PerfilUsuario | RootStack (solo con sesión) | Foto o nombre del autor en el feed, el Detalle, un comentario o una tarjeta de perfil | { uid, nombre, handle, avatar?, ejemplo? } | Perfil de otra cuenta: botón volver, cabecera con nombre y @handle, y pestañas Reportes y Reposts (Likes y Guardados son privados). Si el autor es el usuario de la sesión se va a la pestaña Perfil. Los autores de ejemplo muestran solo sus reportes locales |
| Notificaciones | RootStack (solo con sesión) | Campana del header de Inicio | — | Likes, reposts y comentarios recibidos (últimos 50) con icono por tipo, tiempo relativo y punto en las no leídas. "Marcar todas como leídas". Estados cargando, error con Reintentar, vacío ("Aún no tienes notificaciones") y lista, con pull-to-refresh. Tocar una abre `Reporte` y la marca como leída |
| Reporte | RootStack (solo con sesión) | Tarjeta en PerfilUsuario o en Buscar, o una notificación | { id, enfocarComentario? } | El mismo `DetalleReporteScreen`, apilado sobre el perfil para que al volver se regrese a él |
| NuevoReporte | RootStack (modal, solo con sesión) | Inicio, Buscar, Perfil (botón +) | — | Formulario nuevo reporte; publica en Firestore |
| MisReportes | RootStack (solo con sesión) | Asistente IA (acción local de navegación) | — | Reportes del usuario pedidos a Firestore, con estados cargando, error con Reintentar, vacío y datos |
| Login | RootStack (solo sin sesión) | Arranque sin sesión guardada, al cerrar sesión, enlace desde Registro | — | Inicio de sesión con correo y contraseña |
| Registro | RootStack (solo sin sesión) | Enlace "Crea una" en Login | — | Crear cuenta con nombre, correo, contraseña y confirmación |

## Pestañas principales: deslizar para cambiar

`Main` es un `createMaterialTopTabNavigator` (`@react-navigation/material-top-tabs` + `react-native-pager-view`) con `tabBarPosition: 'bottom'`. Se cambia entre Inicio, Buscar y Perfil tocando el icono o deslizando el dedo de lado.

- La barra es `BarraPestanas` (`src/components/BarraPestanas.js`): envuelve `MaterialTopTabBar` y suma el área segura inferior, que este navigator no reserva. Mantiene los iconos Ionicons (relleno el activo), los colores `tabActive` / `tabInactive`, el fondo de tarjeta y el borde superior; sin etiquetas ni indicador.
- `lazy: true`: cada pestaña se monta la primera vez que se visita, como con las bottom tabs. Buscar pide sus reportes recién al abrirla.
- En `DetalleReporte` (dentro de InicioTab) el deslizamiento se desactiva (`swipeEnabled` según `getFocusedRouteNameFromRoute`), para que el gesto no saque del reporte y no compita con volver atrás en iOS.
- Conflicto de gestos: en Android el pager (ViewPager2) no deja desplazar un scroll horizontal anidado en la misma dirección. Por eso `PestanasPerfil` (Reportes, Reposts, Likes, Guardados) es una fila fija de ancho repartido y no un `ScrollView` horizontal; en pantallas angostas oculta los iconos y achica el texto. Los chips de Buscar se envuelven en filas por la misma razón. Regla para pantallas nuevas dentro de las pestañas: no usar listas o carruseles horizontales.
- `react-native-pager-view` es código nativo, pero viene incluido en Expo Go (SDK 57); en un build de EAS se incluye solo.

## Buscar (Explorar)

Sin colecciones, índices ni reglas nuevas: al abrir la pestaña se piden los últimos 100 reportes (`getFeedReportes(100)`, `orderBy('creadoEn', 'desc')`) y todo se filtra en el cliente (`src/utils/busqueda.js`), con un debounce de 250 ms sobre el texto.

| Modo | Qué busca | Resultado |
|------|-----------|-----------|
| Reportes | Título, descripción y ubicación, sin distinguir mayúsculas ni tildes | `TarjetaReporte` con `AccionesReporte`; tocar abre `Reporte` (push en el RootStack, se vuelve a la búsqueda) |
| Categorías | Chips Todas / Luminaria / Agua / Equipo / Otro, combinables con el texto | Igual que Reportes |
| Personas | Autores únicos de esos reportes, por nombre o @handle (la @ es opcional) | Fila con iniciales, nombre, @handle y cuántos reportes tiene; tocar abre su perfil con `useAbrirPerfil` (el propio va a la pestaña Perfil) |

Limitaciones:

- **Personas solo encuentra a quienes ya publicaron un reporte**, y solo si ese reporte está entre los últimos 100. No hay una colección pública de usuarios que consultar.
- Los reportes más antiguos que los últimos 100 no aparecen en ningún modo.
- La lista se actualiza al abrir la pestaña por primera vez o al deslizar hacia abajo; no en vivo.

## Navegación anidada desde Perfil

DetalleReporte vive dentro de InicioTab, así que desde Perfil se navega con anidación:

```js
navigation.navigate('InicioTab', { screen: 'DetalleReporte', params: { id } });
```

`Chat` y `NuevoReporte` están en el RootStack; desde Perfil basta `navigation.navigate('Chat')`, porque la acción sube hasta el navigator que tiene esa ruta. La pestaña Reportes del Perfil reemplazó al botón "Mis reportes"; la pantalla `MisReportes` sigue existiendo para el asistente.

## Flujo de sesión

`SesionProvider` (`src/context/SesionContext.js`) escucha a Firebase con `escucharSesion` y expone `estado`: `'cargando'`, `'sinSesion'` o `'conSesion'`. En `App.js`:

- `Raiz` muestra un `ActivityIndicator` mientras `estado === 'cargando'`, así no se ve Login por un instante cuando sí hay sesión guardada.
- `useEstaLogueado` (`estado === 'conSesion'`) y `useNoEstaLogueado` (`estado === 'sinSesion'`) son las condiciones `if` de la API estática.
- Sin sesión solo existen `Login` y `Registro`. Con sesión solo existen `Main`, `NuevoReporte` y `MisReportes`.
- Login y Registro nunca llaman a `navigate()` después de entrar: cuando Firebase avisa que hay usuario, cambia `estado` y React Navigation cambia las pantallas solo.
- Cerrar sesión (menú ⋯ del Perfil, con confirmación) usa `useCerrarSesion`: Firebase avisa `null`, desaparecen las pantallas protegidas y vuelve `Login`.

## Perfil de otro usuario

`useAbrirPerfil` (`src/hooks/useAbrirPerfil.js`) decide a dónde ir al tocar un autor:

- Si es el usuario de la sesión: `navigate('Main', { screen: 'PerfilTab' }, { pop: true })`. Con `pop` se vuelve a las pestañas en vez de apilar otra copia de `Main` (en React Navigation 7 `navigate` apila si la ruta no es la actual).
- Si es otra cuenta: `StackActions.push('PerfilUsuario', params)`, así se pueden encadenar perfiles y volver uno por uno.

Desde una tarjeta de `PerfilUsuario` se abre la ruta `Reporte` (el mismo Detalle en el RootStack) con `push`, para volver al perfil y no al feed.
