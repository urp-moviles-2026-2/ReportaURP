// Catálogo de lo que la app hace de verdad. El asistente solo puede ofrecer esto:
// si algo no está aquí, debe decir que la app no lo hace. Al agregar o quitar una
// función de la app, se actualiza esta lista (el prompt de src/services/asistente.js
// se arma con ella).
// ruta: nombre de la pantalla que abre, o null si no se abre directamente
export const FUNCIONALIDADES = [
  {
    id: 'ver-feed',
    titulo: 'Ver el feed del campus',
    descripcion:
      'En Inicio se ven los últimos reportes publicados por todas las cuentas. Se actualiza deslizando hacia abajo. Se cambia entre Inicio, Buscar y Perfil tocando los iconos de abajo o deslizando el dedo de lado.',
    ruta: 'InicioTab',
  },
  {
    id: 'publicar-reporte',
    titulo: 'Publicar un reporte',
    descripcion:
      'Con el botón + se reporta una incidencia con título, descripción opcional, categoría (luminaria, agua, equipo u otro) y ubicación. La ubicación se escribe a mano o con el botón "Usar mi ubicación", que usa el GPS si das permiso.',
    ruta: 'NuevoReporte',
  },
  {
    id: 'detalle-reporte',
    titulo: 'Ver el detalle de un reporte',
    descripcion:
      'Al tocar un reporte se ve su texto completo, categoría, ubicación y comentarios. Si se publicó con GPS, aparece "Ver en mapa", que lo abre en Google Maps.',
    ruta: null,
  },
  {
    id: 'like-repost',
    titulo: 'Dar like y repostear',
    descripcion:
      'Debajo de cada reporte están el corazón (like) y el icono de repost. Se tocan otra vez para quitarlos.',
    ruta: null,
  },
  {
    id: 'comentar',
    titulo: 'Comentar un reporte',
    descripcion:
      'Con el icono de comentario, o dentro del detalle del reporte, se escribe un comentario de hasta 280 caracteres.',
    ruta: null,
  },
  {
    id: 'guardar',
    titulo: 'Guardar reportes',
    descripcion:
      'El icono de marcador guarda un reporte. Los guardados son privados y se ven en la pestaña Guardados de tu perfil.',
    ruta: null,
  },
  {
    id: 'compartir',
    titulo: 'Compartir un reporte',
    descripcion:
      'El icono de compartir envía el título y la ubicación del reporte por las apps del teléfono (WhatsApp, correo, etc.).',
    ruta: null,
  },
  {
    id: 'eliminar-reporte',
    titulo: 'Eliminar un reporte propio',
    descripcion:
      'En tus propios reportes aparece el menú de tres puntos con "Eliminar reporte". Pide confirmación.',
    ruta: null,
  },
  {
    id: 'buscar',
    titulo: 'Buscar',
    descripcion:
      'En la pestaña Buscar se busca entre los últimos 100 reportes por palabra (título, texto o ubicación), por categoría o por personas (nombre o @usuario). Solo se encuentra a las personas que ya publicaron algún reporte.',
    ruta: 'BuscarTab',
  },
  {
    id: 'perfil',
    titulo: 'Tu perfil',
    descripcion:
      'En Perfil están tus pestañas Reportes, Reposts, Likes y Guardados. Desde ahí puedes editar tu nombre con "Editar perfil", compartir tu perfil y cerrar sesión desde el menú de tres puntos.',
    ruta: 'PerfilTab',
  },
  {
    id: 'perfil-ajeno',
    titulo: 'Ver el perfil de otra persona',
    descripcion:
      'Al tocar la foto o el nombre del autor de un reporte o comentario se abre su perfil, con sus pestañas Reportes y Reposts.',
    ruta: null,
  },
  {
    id: 'notificaciones',
    titulo: 'Notificaciones',
    descripcion:
      'La campana del encabezado de Inicio muestra cuántas notificaciones sin leer tienes: likes, reposts y comentarios que otras personas hicieron en tus reportes. Al tocar una se abre el reporte; también se pueden marcar todas como leídas. Se actualizan al volver a Inicio, no al instante, y no llegan como notificaciones del teléfono.',
    ruta: 'Notificaciones',
  },
  {
    id: 'asistente',
    titulo: 'Asistente IA',
    descripcion:
      'El icono de destellos en Inicio o en tu perfil abre este chat, que explica qué hace la app y cómo usarla.',
    ruta: 'Chat',
  },
];
