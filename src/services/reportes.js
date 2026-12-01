import {
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  addDoc,
  doc,
  deleteDoc,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { handleDe } from '../utils/usuario';

// Reglas: cualquiera con sesión lee la colección; solo se crean reportes con el uid
// propio y solo el dueño los borra. Ver docs/autenticacion.md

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
  };
}

const masRecientePrimero = (a, b) => b.creadoEn.localeCompare(a.creadoEn);

// Feed de la comunidad: los últimos reportes de todas las cuentas
export async function getFeedReportes() {
  const consulta = query(reportesRef, orderBy('creadoEn', 'desc'), limit(LIMITE_FEED));
  const snapshot = await getDocs(consulta);
  return snapshot.docs.map((d) => mapearReporte(d.id, d.data()));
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

// autor: el usuario de la sesión ({ nombre, correo }), para mostrarlo en el feed de otros
export async function crearReporte({ texto, ubicacion, categoria }, autor) {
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
  const ref = await addDoc(reportesRef, datos);
  return mapearReporte(ref.id, datos);
}

// Las reglas solo dejan borrar al dueño; si no lo es, Firestore rechaza la operación
export function borrarReporte(id) {
  return deleteDoc(doc(db, 'reportes', String(id)));
}
