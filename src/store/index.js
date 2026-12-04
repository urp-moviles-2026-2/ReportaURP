import { configureStore } from '@reduxjs/toolkit';
import reportesReducer from './reportesSlice';
import notificacionesReducer from './notificacionesSlice';

export const store = configureStore({
  reducer: {
    reportes: reportesReducer,
    notificaciones: notificacionesReducer,
  },
});
