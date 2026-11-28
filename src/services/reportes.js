import { collection, query, where, getDocs, addDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

// Las reglas de Firestore solo dejan leer y crear reportes cuyo userId es el del token

const reportesRef = collection(db, 'reportes');

function uidActual() {
  const user = auth.currentUser;
  if (!user) throw new Error('No hay una sesión activa');
  return user.uid;
}

// Documento de Firestore -> modelo de la app (mismos nombres que usa el store)
function mapearReporte(id, datos) {
  return {
    id,
    userId: datos.userId,
    text: datos.texto,
    location: datos.ubicacion,
    categoria: datos.categoria,
    creadoEn: datos.creadoEn,
  };
}

export async function getMisReportes() {
  // Sin orderBy: combinado con el where pediría un índice compuesto
  const consulta = query(reportesRef, where('userId', '==', uidActual()));
  const snapshot = await getDocs(consulta);
  return snapshot.docs
    .map((doc) => mapearReporte(doc.id, doc.data()))
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
}

export async function crearReporte({ texto, ubicacion, categoria }) {
  // ISO y no Date: el mismo valor va al store, que solo guarda datos serializables
  const datos = {
    userId: uidActual(),
    texto,
    ubicacion,
    categoria,
    creadoEn: new Date().toISOString(),
  };
  const ref = await addDoc(reportesRef, datos);
  return mapearReporte(ref.id, datos);
}
