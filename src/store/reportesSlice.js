import { createSlice, createSelector, nanoid } from '@reduxjs/toolkit';
import { iniciales, handleDe } from '../utils/usuario';

// Texto que se muestra en el feed; también se guarda así en Firestore
export const textoDeReporte = ({ titulo, descripcion }) =>
  descripcion ? `${titulo}\n${descripcion}` : titulo;

// Los ids pueden ser número (ejemplos) o string (nanoid), se comparan como texto
const mismoId = (a, b) => String(a) === String(b);

const initialState = {
  items: [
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
    },
  ],
};

const reportesSlice = createSlice({
  name: 'reportes',
  initialState,
  reducers: {
    agregarReporte: {
      reducer(state, action) {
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

export const { agregarReporte, alternarLike, eliminarReporte, reiniciarReportes } =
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
