import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDoc,
  getDocs,
  addDoc,
  doc,
  deleteDoc,
  setDoc,
  updateDoc,
  writeBatch,
  arrayUnion,
  arrayRemove,
  increment,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { handleDe } from '../utils/usuario';

// Reglas: cualquiera con sesión lee la colección; solo se crean reportes con el uid
// propio y solo el dueño los borra. Los demás solo pueden tocar likedBy, repostedBy y
// comentariosCount. Ver docs/autenticacion.md

const reportesRef = collection(db, 'reportes');
const LIMITE_FEED = 30;

function uidActual() {
  const user = auth.currentUser;
  if (!user) throw new Error('No hay una sesión activa');
  return user.uid;
}

// Documento de Firestore -> modelo de la app. Los reportes creados antes del feed
// compartido no tienen autor ni contadores: se completan con valores por defecto
function mapearReporte(id, datos) {
  return {
    id,
    userId: datos.userId,
    text: datos.texto ?? '',
    location: datos.ubicacion ?? '',
    categoria: datos.categoria ?? '',
    creadoEn: datos.creadoEn ?? new Date(0).toISOString(),
    autorNombre: datos.autorNombre || 'Usuario URP',
    autorHandle: datos.autorHandle ?? '',
    likedBy: datos.likedBy ?? [],
    repostedBy: datos.repostedBy ?? [],
    comentariosCount: datos.comentariosCount ?? 0,
    // Opcionales: solo si el autor usó "Usar mi ubicación" al publicar
    lat: typeof datos.lat === 'number' ? datos.lat : null,
    lng: typeof datos.lng === 'number' ? datos.lng : null,
  };
}

const masRecientePrimero = (a, b) => b.creadoEn.localeCompare(a.creadoEn);

// Feed de la comunidad: los últimos reportes de todas las cuentas. Buscar pide más
// (limite 100) para filtrar en el cliente sin colecciones ni índices nuevos
export async function getFeedReportes(limite = LIMITE_FEED) {
  const consulta = query(reportesRef, orderBy('creadoEn', 'desc'), limit(limite));
  const snapshot = await getDocs(consulta);
  return snapshot.docs.map((d) => mapearReporte(d.id, d.data()));
}

// Un reporte por id, o null si ya se borró. Lo usan las notificaciones para abrir un
// reporte que no está entre los cargados en el store
export async function getReporte(id) {
  const snapshot = await getDoc(doc(db, 'reportes', String(id)));
  return snapshot.exists() ? mapearReporte(snapshot.id, snapshot.data()) : null;
}

// Sin orderBy: combinado con el where pediría un índice compuesto
export async function getReportesDe(userId) {
  const consulta = query(reportesRef, where('userId', '==', userId));
  const snapshot = await getDocs(consulta);
  return snapshot.docs.map((d) => mapearReporte(d.id, d.data())).sort(masRecientePrimero);
}

export function getMisReportes() {
  return getReportesDe(uidActual());
}

// autor: el usuario de la sesión ({ nombre, correo }), para mostrarlo en el feed de otros.
// lat y lng son opcionales: sin GPS el reporte se guarda igual, sin esos campos
export async function crearReporte({ texto, ubicacion, categoria, lat, lng }, autor) {
  // ISO y no Date: el mismo valor va al store, que solo guarda datos serializables
  const datos = {
    userId: uidActual(),
    texto,
    ubicacion,
    categoria,
    creadoEn: new Date().toISOString(),
    autorNombre: autor?.nombre ?? '',
    autorHandle: handleDe(autor?.correo),
    likedBy: [],
    repostedBy: [],
    comentariosCount: 0,
  };
  if (typeof lat === 'number' && typeof lng === 'number') {
    datos.lat = lat;
    datos.lng = lng;
  }
  const ref = await addDoc(reportesRef, datos);
  return mapearReporte(ref.id, datos);
}

// Las reglas solo dejan borrar al dueño; si no lo es, Firestore rechaza la operación
export function borrarReporte(id) {
  return deleteDoc(doc(db, 'reportes', String(id)));
}

// Like y repost: arrayUnion/arrayRemove no pisan lo que marcaron otras cuentas a la vez
const campoDeLista = (campo, uid, activo) => ({
  [campo]: activo ? arrayUnion(uid) : arrayRemove(uid),
});

export function marcarLike(id, activo) {
  return updateDoc(doc(db, 'reportes', String(id)), campoDeLista('likedBy', uidActual(), activo));
}

export function marcarRepost(id, activo) {
  return updateDoc(doc(db, 'reportes', String(id)), campoDeLista('repostedBy', uidActual(), activo));
}

// Comentarios: subcolección reportes/{id}/comentarios, del más antiguo al más nuevo
const comentariosDe = (reporteId) => collection(db, 'reportes', String(reporteId), 'comentarios');

export async function getComentarios(reporteId) {
  const snapshot = await getDocs(query(comentariosDe(reporteId), orderBy('creadoEn', 'asc')));
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// El comentario y el contador del reporte se escriben juntos: o entran los dos o ninguno
export async function crearComentario(reporteId, texto, autor) {
  const ref = doc(comentariosDe(reporteId));
  const comentario = {
    userId: uidActual(),
    autorNombre: autor?.nombre || 'Usuario URP',
    autorHandle: handleDe(autor?.correo),
    texto,
    creadoEn: new Date().toISOString(),
  };
  const lote = writeBatch(db);
  lote.set(ref, comentario);
  lote.update(doc(db, 'reportes', String(reporteId)), { comentariosCount: increment(1) });
  await lote.commit();
  return { id: ref.id, ...comentario };
}

// Guardados: privados de cada cuenta en usuarios/{uid}/guardados/{reporteId}
const guardadosDe = (uid) => collection(db, 'usuarios', uid, 'guardados');

export async function getGuardados() {
  const snapshot = await getDocs(guardadosDe(uidActual()));
  return snapshot.docs.map((d) => d.id);
}

export function marcarGuardado(reporteId, activo) {
  const ref = doc(guardadosDe(uidActual()), String(reporteId));
  return activo ? setDoc(ref, { creadoEn: new Date().toISOString() }) : deleteDoc(ref);
}

// Pestañas del Perfil. Sin orderBy: con el array-contains pediría un índice compuesto
async function getReportesConUid(campo, uid) {
  const consulta = query(reportesRef, where(campo, 'array-contains', uid));
  const snapshot = await getDocs(consulta);
  return snapshot.docs.map((d) => mapearReporte(d.id, d.data())).sort(masRecientePrimero);
}

export function getRepostsDe(uid) {
  return getReportesConUid('repostedBy', uid);
}

export function getLikesDe(uid) {
  return getReportesConUid('likedBy', uid);
}

// Los guardados solo tienen el id: se trae cada reporte y se omiten los que ya se borraron
export async function getReportesGuardados() {
  const ids = await getGuardados();
  const snapshots = await Promise.all(ids.map((id) => getDoc(doc(db, 'reportes', id))));
  return snapshots
    .filter((d) => d.exists())
    .map((d) => mapearReporte(d.id, d.data()))
    .sort(masRecientePrimero);
}
