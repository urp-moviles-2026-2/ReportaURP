// Tiempo transcurrido al estilo de X: 'ahora', '5 min', '3 h', '2 d' o la fecha corta
export function tiempoRelativo(iso) {
  const minutos = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutos < 1) return 'ahora';
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `${horas} h`;
  const dias = Math.floor(horas / 24);
  if (dias < 7) return `${dias} d`;
  return new Date(iso).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
}

// Los reportes de ejemplo traen el tiempo ya escrito; los reales, su fecha ISO
export const tiempoDe = (reporte) =>
  reporte.creadoEn ? tiempoRelativo(reporte.creadoEn) : reporte.time;
