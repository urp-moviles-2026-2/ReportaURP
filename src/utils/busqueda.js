// Búsqueda en el cliente para la pantalla Buscar (Explorar). Trabaja sobre los reportes
// del store (forma de aElementoDelFeed: text, location, categoria, author, username...)

const SIN_TILDES = { á: 'a', à: 'a', ä: 'a', é: 'e', è: 'e', ë: 'e', í: 'i', ì: 'i', ï: 'i',
  ó: 'o', ò: 'o', ö: 'o', ú: 'u', ù: 'u', ü: 'u', ñ: 'n' };

// 'Pabellón Ñ' -> 'pabellon n'. Sin mayúsculas ni tildes, para comparar como lo escribe
// la gente en el celular. Con un mapa y no con normalize() para no depender del motor
export const normalizar = (texto = '') =>
  String(texto)
    .toLowerCase()
    .replace(/[áàäéèëíìïóòöúùüñ]/g, (letra) => SIN_TILDES[letra])
    .trim();

// Reportes cuyo título, descripción o ubicación contienen la consulta. El título y la
// descripción viven juntos en text ("título\ndescripción"). categoria: '' para todas
export function filtrarReportes(reportes, consulta, categoria = '') {
  const q = normalizar(consulta);
  return reportes.filter((r) => {
    if (categoria && r.categoria !== categoria) return false;
    if (!q) return true;
    return normalizar(r.text).includes(q) || normalizar(r.location).includes(q);
  });
}

// Autores únicos de una lista de reportes, con cuántos publicó cada uno. Solo aparecen
// quienes tienen al menos un reporte entre los cargados (limitación de no tener una
// colección de usuarios). Los reportes sin userId (ejemplos) no cuentan
export function autoresDe(reportes) {
  const porUid = new Map();
  reportes.forEach((r) => {
    if (!r.userId) return;
    const previo = porUid.get(r.userId);
    if (previo) {
      previo.reportes += 1;
      return;
    }
    porUid.set(r.userId, {
      uid: r.userId,
      nombre: r.author,
      handle: r.username,
      avatar: r.avatar,
      reportes: 1,
    });
  });
  return [...porUid.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

// Personas por nombre o @handle; la arroba de la consulta es opcional
export function filtrarPersonas(personas, consulta) {
  const q = normalizar(consulta).replace(/^@/, '');
  if (!q) return personas;
  return personas.filter(
    (p) => normalizar(p.nombre).includes(q) || normalizar(p.handle).replace(/^@/, '').includes(q)
  );
}
