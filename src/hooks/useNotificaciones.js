import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import {
  getNotificaciones,
  marcarLeida as marcarLeidaEnServidor,
  marcarTodasLeidas as marcarTodasEnServidor,
} from '../services/notificaciones';
import {
  notificacionesCargando,
  notificacionesCargadas,
  notificacionesFallaron,
  notificacionesMarcadas,
  selectNotificaciones,
  selectEstadoNotificaciones,
  selectNoLeidas,
} from '../store/notificacionesSlice';

// Bandeja de la sesión: la usan la campana de Inicio (recarga al enfocar) y
// NotificacionesScreen. Sin tiempo real: lo nuevo aparece al recargar
export function useNotificaciones() {
  const dispatch = useDispatch();
  const items = useSelector(selectNotificaciones);
  const estado = useSelector(selectEstadoNotificaciones);
  const noLeidas = useSelector(selectNoLeidas);

  // Con then: el store cambia en los callbacks de la promesa
  const cargar = useCallback(
    () =>
      getNotificaciones().then(
        (lista) => dispatch(notificacionesCargadas(lista)),
        (error) => {
          console.log('Error al cargar notificaciones:', error?.code ?? error);
          dispatch(notificacionesFallaron());
        }
      ),
    [dispatch]
  );

  const reintentar = useCallback(() => {
    dispatch(notificacionesCargando());
    return cargar();
  }, [dispatch, cargar]);

  // Optimista y en silencio: si falla, el punto vuelve a aparecer y ya
  const marcarLeida = useCallback(
    (id) => {
      dispatch(notificacionesMarcadas([id]));
      marcarLeidaEnServidor(id).catch((error) => {
        console.log('Error al marcar como leída:', error?.code ?? error);
        dispatch(notificacionesMarcadas([id], false));
      });
    },
    [dispatch]
  );

  const marcarTodas = useCallback(() => {
    const ids = noLeidas.map((n) => n.id);
    if (ids.length === 0) return;
    dispatch(notificacionesMarcadas(ids));
    marcarTodasEnServidor(ids).catch((error) => {
      console.log('Error al marcar todas como leídas:', error?.code ?? error);
      dispatch(notificacionesMarcadas(ids, false));
      Alert.alert('No se pudieron marcar como leídas', 'Revisa tu conexión e inténtalo de nuevo.');
    });
  }, [dispatch, noLeidas]);

  return {
    items,
    estado,
    noLeidas: noLeidas.length,
    cargar,
    reintentar,
    marcarLeida,
    marcarTodas,
  };
}
