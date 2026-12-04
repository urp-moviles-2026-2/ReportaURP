import {
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  addDoc,
  doc,
  setDoc,
  deleteDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { handleDe } from '../utils/usuario';

// Notificaciones dentro de la app (no push). Cada cuenta tiene su bandeja en
// usuarios/{dueño}/notificaciones/{id}. Las escribe quien da like, repostea o comenta;
// solo el dueño las lee y las marca como leídas. Ver docs/autenticacion.md

const LIMITE_NOTIFICACIONES = 50;
const MAX_TEXTO_COMENTARIO = 80;

function uidActual() {
  const user = auth.currentUser;
  if (!user) throw new Error('No hay una sesión activa');
  return user.uid;
}

const bandejaDe = (uid) => collection(db, 'usuarios', uid, 'notificaciones');

// Like y repost usan un id fijo por actor y reporte: alternar no crea duplicados y
// quitar el like sabe qué documento borrar
const idDeterminista = (tipo, actorId, reporteId) => `${tipo}_${actorId}_${reporteId}`;

// duenoId: autor del reporte. actor: el usuario de la sesión ({ nombre, correo }).
// texto solo para comentarios (se guardan los primeros 80 caracteres)
export async function crearNotificacion(duenoId, { tipo, reporteId, reporteTitulo, texto }, actor) {
  const actorId = uidActual();
  const datos = {
    tipo,
    actorId,
    actorNombre: actor?.nombre || 'Usuario URP',
    actorHandle: handleDe(actor?.correo),
    reporteId: String(reporteId),
    reporteTitulo: reporteTitulo ?? '',
    creadoEn: new Date().toISOString(),
    leida: false,
  };
  if (tipo === 'comentario') {
    datos.texto = (texto ?? '').slice(0, MAX_TEXTO_COMENTARIO);
    await addDoc(bandejaDe(duenoId), datos);
    return;
  }
  await setDoc(doc(bandejaDe(duenoId), idDeterminista(tipo, actorId, reporteId)), datos);
}

// Al quitar un like o un repost se borra la notificación que había creado
// async: si no hay sesión, el error queda en la promesa y el .catch del llamador lo ignora
export async function borrarNotificacion(duenoId, tipo, reporteId) {
  return deleteDoc(doc(bandejaDe(duenoId), idDeterminista(tipo, uidActual(), reporteId)));
}

// Las últimas 50 de la sesión, de la más nueva a la más antigua. Un solo orderBy: no
// pide índice compuesto
export async function getNotificaciones() {
  const consulta = query(
    bandejaDe(uidActual()),
    orderBy('creadoEn', 'desc'),
    limit(LIMITE_NOTIFICACIONES)
  );
  const snapshot = await getDocs(consulta);
  return snapshot.docs.map((d) => {
    const datos = d.data();
    return {
      id: d.id,
      tipo: datos.tipo,
      actorId: datos.actorId ?? '',
      actorNombre: datos.actorNombre || 'Usuario URP',
      actorHandle: datos.actorHandle ?? '',
      reporteId: datos.reporteId ?? '',
      reporteTitulo: datos.reporteTitulo ?? '',
      texto: datos.texto ?? '',
      creadoEn: datos.creadoEn ?? new Date(0).toISOString(),
      leida: Boolean(datos.leida),
    };
  });
}

export function marcarLeida(id) {
  return updateDoc(doc(bandejaDe(uidActual()), id), { leida: true });
}

// ids: las no leídas que se ven en pantalla (como máximo 50, lejos del límite de 500
// operaciones de un writeBatch). O se marcan todas o ninguna
export async function marcarTodasLeidas(ids) {
  if (ids.length === 0) return;
  const bandeja = bandejaDe(uidActual());
  const lote = writeBatch(db);
  ids.forEach((id) => lote.update(doc(bandeja, id), { leida: true }));
  await lote.commit();
}
