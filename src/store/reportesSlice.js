import { createSlice, createSelector, nanoid } from '@reduxjs/toolkit';
import { iniciales, handleDe } from '../utils/usuario';

// Texto que se muestra en el feed; también se guarda así en Firestore
export const textoDeReporte = ({ titulo, descripcion }) =>
  descripcion ? `${titulo}\n${descripcion}` : titulo;

// Los ids pueden ser número (ejemplos) o string (Firestore), se comparan como texto
const mismoId = (a, b) => String(a) === String(b);

// Reportes de ejemplo: solo se ven mientras el feed de Firestore está vacío. No existen
// en el servidor, así que sus likes, reposts y comentarios son locales. likesBase y
// repostsBase son los contadores inventados que traen de fábrica
const EJEMPLOS = [
  {
    id: 1,
    author: 'Sofia Orbe',
    username: '@sofiaorbe',
    time: '2 h',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&q=80',
    text: 'Luminaria reparada en el Pabellón A. La iluminación en la tarde quedó excelente para el camino de salida.',
    image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80',
    location: 'Campus Central URP',
    comments: 26,
    likesBase: 204,
    repostsBase: 11,
    likedBy: [],
    repostedBy: [],
    ejemplo: true,
  },
  {
    id: 42,
    author: 'Nicolás Barros',
    username: '@nbarros',
    verified: true,
    time: '18 min',
    avatar: 'NB',
    text: 'Reportado el proyector del Aula 301. Ya vinieron de soporte técnico a revisar el cableado HDMI.',
    comments: 18,
    likesBase: 318,
    repostsBase: 42,
    likedBy: [],
    repostedBy: [],
    ejemplo: true,
  },
];

const initialState = {
  items: EJEMPLOS, // el feed, en orden
  // Reportes que llegaron por el Perfil y no están entre los 30 del feed. Así el like,
  // el repost y el Detalle funcionan igual con ellos
  otros: [],
  guardados: [], // ids (texto) de los reportes que guardó el usuario de la sesión
  comentariosLocales: {}, // comentarios de los reportes de ejemplo, por id
};

// Reporte del servicio -> elemento del feed
function aElementoDelFeed(reporte) {
  return {
    id: reporte.id,
    userId: reporte.userId,
    creadoEn: reporte.creadoEn,
    author: reporte.autorNombre,
    username: reporte.autorHandle,
    avatar: iniciales(reporte.autorNombre),
    text: reporte.text,
    location: reporte.location,
    categoria: reporte.categoria,
    comments: reporte.comentariosCount,
    likedBy: reporte.likedBy,
    repostedBy: reporte.repostedBy,
    lat: reporte.lat,
    lng: reporte.lng,
  };
}

// Contadores y estado para la vista: salen de las listas de uids
export const interaccionesDe = (reporte, uid) => ({
  conLike: reporte.likedBy.includes(uid),
  likes: (reporte.likesBase ?? 0) + reporte.likedBy.length,
  reposteado: reporte.repostedBy.includes(uid),
  reposts: (reporte.repostsBase ?? 0) + reporte.repostedBy.length,
});

// Primero en el feed y luego en los demás: si está en los dos, manda el del feed
const buscar = (state, id) =>
  state.items.find((r) => mismoId(r.id, id)) ?? state.otros.find((r) => mismoId(r.id, id));

// Agrega o quita el uid de una lista; se usa igual para aplicar y para revertir
function alternarEnLista(state, campo, { id, uid }) {
  const reporte = buscar(state, id);
  if (!reporte) return;
  const lista = reporte[campo];
  reporte[campo] = lista.includes(uid) ? lista.filter((u) => u !== uid) : [...lista, uid];
}

const reportesSlice = createSlice({
  name: 'reportes',
  initialState,
  reducers: {
    agregarReporte: {
      reducer(state, action) {
        // El primer reporte real reemplaza a los de ejemplo
        state.items = state.items.filter((r) => !r.ejemplo);
        state.items.unshift(action.payload);
      },
      // autor es el usuario de la sesión; id y creadoEn vienen de Firestore si ya se guardó
      prepare({ titulo, descripcion, ubicacion, categoria, autor, id, creadoEn, lat, lng }) {
        return {
          payload: {
            id: id ?? nanoid(),
            creadoEn: creadoEn ?? new Date().toISOString(),
            userId: autor.id,
            author: autor.nombre,
            username: handleDe(autor.correo),
            avatar: iniciales(autor.nombre),
            time: 'ahora',
            titulo,
            descripcion,
            text: textoDeReporte({ titulo, descripcion }),
            location: ubicacion,
            categoria,
            comments: 0,
            likedBy: [],
            repostedBy: [],
            lat: lat ?? null,
            lng: lng ?? null,
          },
        };
      },
    },
    // Reemplaza el feed con lo que llegó de Firestore. Si está vacío se quedan los
    // ejemplos, con lo que el usuario ya les haya marcado
    feedCargado: {
      reducer(state, action) {
        const { reportes } = action.payload;
        if (reportes.length > 0) {
          state.items = reportes;
        } else if (!state.items.every((r) => r.ejemplo)) {
          state.items = EJEMPLOS;
        }
      },
      prepare(reportes) {
        return { payload: { reportes: reportes.map(aElementoDelFeed) } };
      },
    },
    // Reportes que trae el Perfil: actualiza los que ya están y guarda el resto en otros
    reportesRecibidos: {
      reducer(state, action) {
        action.payload.forEach((nuevo) => {
          const enFeed = state.items.findIndex((r) => mismoId(r.id, nuevo.id));
          if (enFeed !== -1) {
            state.items[enFeed] = nuevo;
            return;
          }
          const enOtros = state.otros.findIndex((r) => mismoId(r.id, nuevo.id));
          if (enOtros !== -1) state.otros[enOtros] = nuevo;
          else state.otros.push(nuevo);
        });
      },
      prepare(reportes) {
        return { payload: reportes.map(aElementoDelFeed) };
      },
    },
    // payload: { id, uid }
    alternarLike(state, action) {
      alternarEnLista(state, 'likedBy', action.payload);
    },
    alternarRepost(state, action) {
      alternarEnLista(state, 'repostedBy', action.payload);
    },
    // payload: { id, cambio } con cambio 1 al comentar y -1 al revertir
    sumarComentarios(state, action) {
      const reporte = buscar(state, action.payload.id);
      if (reporte) reporte.comments += action.payload.cambio;
    },
    comentarioLocalAgregado(state, action) {
      const { reporteId, comentario } = action.payload;
      const clave = String(reporteId);
      state.comentariosLocales[clave] = [...(state.comentariosLocales[clave] ?? []), comentario];
    },
    guardadosCargados(state, action) {
      state.guardados = action.payload.map(String);
    },
    alternarGuardado(state, action) {
      const id = String(action.payload);
      state.guardados = state.guardados.includes(id)
        ? state.guardados.filter((g) => g !== id)
        : [...state.guardados, id];
    },
    eliminarReporte(state, action) {
      state.items = state.items.filter((r) => !mismoId(r.id, action.payload));
      state.otros = state.otros.filter((r) => !mismoId(r.id, action.payload));
    },
    // Al cerrar sesión: vuelve a los ejemplos y descarta lo de la cuenta anterior
    reiniciarReportes() {
      return initialState;
    },
  },
});

export const {
  agregarReporte,
  feedCargado,
  reportesRecibidos,
  alternarLike,
  alternarRepost,
  sumarComentarios,
  comentarioLocalAgregado,
  guardadosCargados,
  alternarGuardado,
  eliminarReporte,
  reiniciarReportes,
} = reportesSlice.actions;

export const selectReportes = (state) => state.reportes.items;
export const selectReportePorId = (id) => (state) => buscar(state.reportes, id);
export const selectGuardados = (state) => state.reportes.guardados;

// Todos los reportes conocidos por id (feed y otros), para armar las listas del Perfil
export const selectMapaReportes = createSelector(
  [selectReportes, (state) => state.reportes.otros],
  (items, otros) => {
    const mapa = new Map(otros.map((r) => [String(r.id), r]));
    items.forEach((r) => mapa.set(String(r.id), r));
    return mapa;
  }
);
export const selectEstaGuardado = (id) => (state) =>
  state.reportes.guardados.includes(String(id));

const SIN_COMENTARIOS = [];
export const selectComentariosLocales = (id) => (state) =>
  state.reportes.comentariosLocales[String(id)] ?? SIN_COMENTARIOS;

export default reportesSlice.reducer;
