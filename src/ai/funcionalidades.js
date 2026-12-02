// Catálogo de lo que la app hace de verdad. El asistente solo puede ofrecer esto:
// si algo no está aquí, debe decir que la app no lo hace.
// ruta: nombre de la pantalla que abre, o null si no se abre directamente
export const FUNCIONALIDADES = [
  {
    id: 'publicar-reporte',
    titulo: 'Publicar un reporte',
    descripcion:
      'Reportar una incidencia del campus con título, descripción, ubicación y categoría (luminaria, agua, equipo u otro).',
    ruta: 'NuevoReporte',
  },
  {
    id: 'mis-reportes',
    titulo: 'Ver mis reportes',
    descripcion: 'Revisar la lista de reportes que publicaste con tu cuenta, del más reciente al más antiguo.',
    ruta: 'MisReportes',
  },
  {
    id: 'ver-feed',
    titulo: 'Ver el feed',
    descripcion: 'Ver en Inicio los reportes publicados por la comunidad del campus.',
    ruta: 'InicioTab',
  },
  {
    id: 'detalle-reporte',
    titulo: 'Ver el detalle de un reporte',
    descripcion: 'Tocar un reporte del feed para ver su texto completo, categoría y ubicación.',
    ruta: null,
  },
  {
    id: 'perfil',
    titulo: 'Ver tu perfil y cerrar sesión',
    descripcion:
      'Ver y editar tu nombre, compartir tu perfil, revisar tus reportes, reposts, likes y guardados, y cerrar sesión desde el menú de tres puntos.',
    ruta: 'PerfilTab',
  },
];
