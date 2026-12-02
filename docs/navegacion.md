# Mapa de navegación — Reporta URP

## Árbol de navigators

Raiz (splash mientras `estado === 'cargando'`)
└── RootStack
    ├── Main (Tabs)              ← solo con sesión
    │   ├── InicioTab (Stack)
    │   │   ├── Inicio          ← lista de reportes del campus
    │   │   └── DetalleReporte  ← params: { id }
    │   ├── BuscarTab
    │   │   └── Buscar
    │   └── PerfilTab
    │       └── Perfil
    ├── NuevoReporte (modal)     ← solo con sesión
    ├── MisReportes              ← solo con sesión, con header
    ├── Login                    ← solo sin sesión
    └── Registro                 ← solo sin sesión

## Tabla de rutas

| Ruta | Navigator | Se llega desde | Params | Qué muestra |
|------|-----------|----------------|--------|-------------|
| Inicio | InicioTab (Stack) | tab Inicio | — | Lista de reportes del campus (store) |
| DetalleReporte | InicioTab (Stack) | Inicio, Perfil | { id, enfocarComentario? } | Reporte leído del store por `id`, con sus acciones, sus comentarios y la caja para responder (se enfoca si se llega desde el icono de comentar). Compartir en el header y, si es tuyo, menú de tres puntos con Eliminar. Si no existe, "Este reporte ya no existe" |
| Buscar | BuscarTab | tab Buscar | — | Buscador por categoría o zona |
| Perfil | PerfilTab | tab Perfil | — | Nombre y @usuario de la sesión, Editar perfil (nombre) y Compartir perfil. Sobre el banner: icono del Asistente IA y menú ⋯ con Cerrar sesión. Pestañas Reportes, Reposts, Likes y Guardados leídas de Firestore, que se recargan al enfocar la pantalla |
| NuevoReporte | RootStack (modal, solo con sesión) | Inicio, Perfil (botón +) | — | Formulario nuevo reporte; publica en Firestore |
| MisReportes | RootStack (solo con sesión) | Asistente IA (acción local de navegación) | — | Reportes del usuario pedidos a Firestore, con estados cargando, error con Reintentar, vacío y datos |
| Login | RootStack (solo sin sesión) | Arranque sin sesión guardada, al cerrar sesión, enlace desde Registro | — | Inicio de sesión con correo y contraseña |
| Registro | RootStack (solo sin sesión) | Enlace "Crea una" en Login | — | Crear cuenta con nombre, correo, contraseña y confirmación |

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
