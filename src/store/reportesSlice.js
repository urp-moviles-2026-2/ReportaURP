import { createSlice, createSelector, nanoid } from '@reduxjs/toolkit';
import { iniciales, handleDe } from '../utils/usuario';

// Texto que se muestra en el feed; también se guarda así en Firestore
export const textoDeReporte = ({ titulo, descripcion }) =>
  descripcion ? `${titulo}\n${descripcion}` : titulo;

// Los ids pueden ser número (ejemplos) o string (nanoid), se comparan como texto
const mismoId = (a, b) => String(a) === String(b);

// Reportes de ejemplo: solo se ven mientras el feed de Firestore está vacío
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
      reposts: 11,
      likes: 204,
      liked: false,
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
      reposts: 42,
      likes: 318,
      liked: false,
      ejemplo: true,
    },
];

const initialState = { items: EJEMPLOS };

// Reporte del servicio -> elemento del feed. liked se calcula con el uid de la sesión
function aElementoDelFeed(reporte, uid) {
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
    reposts: reporte.repostedBy.length,
    likes: reporte.likedBy.length,
    liked: reporte.likedBy.includes(uid),
  };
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
      prepare({ titulo, descripcion, ubicacion, categoria, autor, id, creadoEn }) {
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
            reposts: 0,
            likes: 0,
            liked: false,
          },
        };
      },
    },
    // Reemplaza el feed con lo que llegó de Firestore. Los likes siguen siendo locales
    // por ahora: se conserva lo que el usuario marcó en esta sesión
    feedCargado: {
      reducer(state, action) {
        const { reportes } = action.payload;
        if (reportes.length === 0) {
          state.items = EJEMPLOS;
          return;
        }
        const previos = new Map(state.items.map((r) => [String(r.id), r]));
        state.items = reportes.map((nuevo) => {
          const previo = previos.get(String(nuevo.id));
          return previo ? { ...nuevo, liked: previo.liked, likes: previo.likes } : nuevo;
        });
      },
      prepare(reportes, uid) {
        return { payload: { reportes: reportes.map((r) => aElementoDelFeed(r, uid)) } };
      },
    },
    alternarLike(state, action) {
      const reporte = state.items.find((r) => mismoId(r.id, action.payload));
      if (!reporte) return;
      reporte.liked = !reporte.liked;
      reporte.likes += reporte.liked ? 1 : -1;
    },
    eliminarReporte(state, action) {
      state.items = state.items.filter((r) => !mismoId(r.id, action.payload));
    },
    // Al cerrar sesión: vuelve a los reportes de ejemplo y descarta los del usuario
    reiniciarReportes() {
      return initialState;
    },
  },
});

export const { agregarReporte, feedCargado, alternarLike, eliminarReporte, reiniciarReportes } =
  reportesSlice.actions;

export const selectReportes = (state) => state.reportes.items;
export const selectReportePorId = (id) => (state) =>
  state.reportes.items.find((r) => mismoId(r.id, id));

// Memoizado para devolver el mismo arreglo mientras no cambien los reportes
const filtrarPorUsuario = createSelector(
  [selectReportes, (_state, userId) => userId],
  (items, userId) => items.filter((r) => r.userId === userId)
);
export const selectReportesDe = (userId) => (state) => filtrarPorUsuario(state, userId);

export default reportesSlice.reducer;
