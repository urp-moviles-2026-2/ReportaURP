import { useCallback } from 'react';
import { Alert, Share } from 'react-native';
import { useDispatch } from 'react-redux';
import { useSesion } from '../context/SesionContext';
import { marcarLike, marcarRepost, marcarGuardado } from '../services/reportes';
import { crearNotificacion, borrarNotificacion } from '../services/notificaciones';
import { alternarLike, alternarRepost, alternarGuardado } from '../store/reportesSlice';

// Like, repost y guardar son optimistas: el store cambia al instante y, si Firestore
// falla, se vuelve a alternar para dejarlo como estaba. Los ejemplos se quedan en local.
// Like, repost y comentario avisan al autor del reporte con una notificación
export function useAccionesReporte() {
  const dispatch = useDispatch();
  const { usuario } = useSesion();
  const uid = usuario?.id;

  // Notificación al autor, de mejor esfuerzo: solo después de que Firestore confirmó la
  // acción, nunca por acciones propias ni en reportes de ejemplo, y si falla se ignora
  // sin tocar el like, el repost o el comentario. activo false borra la de like/repost
  const notificar = useCallback(
    (reporte, tipo, activo, texto) => {
      if (reporte.ejemplo || !reporte.userId || reporte.userId === uid) return;
      const datos = {
        tipo,
        reporteId: reporte.id,
        reporteTitulo: (reporte.text ?? '').split('\n')[0],
        texto,
      };
      const tarea = activo
        ? crearNotificacion(reporte.userId, datos, usuario)
        : borrarNotificacion(reporte.userId, tipo, reporte.id);
      tarea.catch((error) =>
        console.log('Notificación no enviada (se ignora):', error?.code ?? error)
      );
    },
    [uid, usuario]
  );

  // alConfirmar corre fuera del try: lo que haga nunca dispara el revert
  const optimista = useCallback(
    async (reporte, accion, guardarEnServidor, mensajeError, alConfirmar) => {
      dispatch(accion);
      if (reporte.ejemplo) return;
      try {
        await guardarEnServidor();
      } catch (error) {
        console.log('Error al guardar la acción:', error?.code ?? error);
        dispatch(accion);
        Alert.alert(mensajeError, 'Revisa tu conexión e inténtalo de nuevo.');
        return;
      }
      alConfirmar?.();
    },
    [dispatch]
  );

  const like = useCallback(
    (reporte) => {
      const activo = !reporte.likedBy.includes(uid);
      optimista(
        reporte,
        alternarLike({ id: reporte.id, uid }),
        () => marcarLike(reporte.id, activo),
        'No se pudo guardar tu like',
        () => notificar(reporte, 'like', activo)
      );
    },
    [optimista, notificar, uid]
  );

  const repost = useCallback(
    (reporte) => {
      const activo = !reporte.repostedBy.includes(uid);
      optimista(
        reporte,
        alternarRepost({ id: reporte.id, uid }),
        () => marcarRepost(reporte.id, activo),
        'No se pudo guardar el repost',
        () => notificar(reporte, 'repost', activo)
      );
    },
    [optimista, notificar, uid]
  );

  const guardar = useCallback(
    (reporte, estaGuardado) => {
      optimista(
        reporte,
        alternarGuardado(reporte.id),
        () => marcarGuardado(reporte.id, !estaGuardado),
        estaGuardado ? 'No se pudo quitar de guardados' : 'No se pudo guardar el reporte'
      );
    },
    [optimista]
  );

  // El Detalle lo llama cuando crearComentario ya se guardó en Firestore
  const notificarComentario = useCallback(
    (reporte, texto) => notificar(reporte, 'comentario', true, texto),
    [notificar]
  );

  return { like, repost, guardar, compartir: compartirReporte, notificarComentario };
}

// Selector del sistema con el título (primera línea), la ubicación y una frase corta
export async function compartirReporte(reporte) {
  const [titulo, ...resto] = reporte.text.split('\n');
  const lineas = [titulo];
  if (resto.length) lineas.push(resto.join(' '));
  if (reporte.location) lineas.push(`Ubicación: ${reporte.location}`);
  lineas.push('Visto en Reporta URP, la app para reportar incidencias del campus.');

  try {
    await Share.share({ title: titulo, message: lineas.join('\n') });
  } catch (error) {
    console.log('Error al compartir:', error?.message ?? error);
  }
}
