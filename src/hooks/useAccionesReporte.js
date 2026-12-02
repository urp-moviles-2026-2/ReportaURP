import { useCallback } from 'react';
import { Alert, Share } from 'react-native';
import { useDispatch } from 'react-redux';
import { useSesion } from '../context/SesionContext';
import { marcarLike, marcarRepost, marcarGuardado } from '../services/reportes';
import { alternarLike, alternarRepost, alternarGuardado } from '../store/reportesSlice';

// Like, repost y guardar son optimistas: el store cambia al instante y, si Firestore
// falla, se vuelve a alternar para dejarlo como estaba. Los ejemplos se quedan en local
export function useAccionesReporte() {
  const dispatch = useDispatch();
  const { usuario } = useSesion();
  const uid = usuario?.id;

  const optimista = useCallback(
    async (reporte, accion, guardarEnServidor, mensajeError) => {
      dispatch(accion);
      if (reporte.ejemplo) return;
      try {
        await guardarEnServidor();
      } catch (error) {
        console.log('Error al guardar la acción:', error?.code ?? error);
        dispatch(accion);
        Alert.alert(mensajeError, 'Revisa tu conexión e inténtalo de nuevo.');
      }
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
        'No se pudo guardar tu like'
      );
    },
    [optimista, uid]
  );

  const repost = useCallback(
    (reporte) => {
      const activo = !reporte.repostedBy.includes(uid);
      optimista(
        reporte,
        alternarRepost({ id: reporte.id, uid }),
        () => marcarRepost(reporte.id, activo),
        'No se pudo guardar el repost'
      );
    },
    [optimista, uid]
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

  return { like, repost, guardar, compartir: compartirReporte };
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
