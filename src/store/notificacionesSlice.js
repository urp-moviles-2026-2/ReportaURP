import { createSlice, createSelector } from '@reduxjs/toolkit';
import { reiniciarReportes } from './reportesSlice';

// Notificaciones de la cuenta de la sesión. Las comparten la campana del header de
// Inicio (contador) y NotificacionesScreen (lista)
const initialState = {
  items: [], // de la más nueva a la más antigua, como las devuelve el servicio
  estado: 'cargando', // 'cargando' | 'error' | 'listo'
};

const notificacionesSlice = createSlice({
  name: 'notificaciones',
  initialState,
  reducers: {
    // Reintentar desde el estado de error: vuelve a mostrar el indicador
    notificacionesCargando(state) {
      if (state.estado === 'error') state.estado = 'cargando';
    },
    notificacionesCargadas(state, action) {
      state.items = action.payload;
      state.estado = 'listo';
    },
    // Si ya había una lista se conserva; solo sin datos se pasa a error
    notificacionesFallaron(state) {
      if (state.estado !== 'listo') state.estado = 'error';
    },
    // payload: ids. leida true al marcar y false al revertir si Firestore falla
    notificacionesMarcadas: {
      reducer(state, action) {
        const { ids, leida } = action.payload;
        state.items.forEach((n) => {
          if (ids.includes(n.id)) n.leida = leida;
        });
      },
      prepare(ids, leida = true) {
        return { payload: { ids, leida } };
      },
    },
  },
  // Al cerrar sesión (useCerrarSesion despacha reiniciarReportes) se vacía la bandeja,
  // para que la siguiente cuenta no vea las notificaciones de la anterior
  extraReducers: (builder) => {
    builder.addCase(reiniciarReportes, () => initialState);
  },
});

export const {
  notificacionesCargando,
  notificacionesCargadas,
  notificacionesFallaron,
  notificacionesMarcadas,
} = notificacionesSlice.actions;

export const selectNotificaciones = (state) => state.notificaciones.items;
export const selectEstadoNotificaciones = (state) => state.notificaciones.estado;
export const selectNoLeidas = createSelector([selectNotificaciones], (items) =>
  items.filter((n) => !n.leida)
);

export default notificacionesSlice.reducer;
