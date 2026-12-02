import { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import {
  getReportesDe,
  getRepostsDe,
  getLikesDe,
  getReportesGuardados,
} from '../services/reportes';
import { reportesRecibidos, selectMapaReportes, selectGuardados } from '../store/reportesSlice';

// Pestañas posibles de un perfil. Cada una sabe cómo cargarse para el dueño del perfil
// (uid) y cómo decidir al instante si un reporte sigue en ella, por ejemplo al quitar
// un like desde la misma lista. vacio recibe si el perfil es propio y el nombre
export const PESTANAS = {
  reportes: {
    clave: 'reportes',
    titulo: 'Reportes',
    icono: 'document-text-outline',
    cargar: (uid) => getReportesDe(uid),
    pertenece: (r, uid) => r.userId === uid,
    vacio: (propio, nombre) =>
      propio
        ? 'Aún no publicaste reportes. Usa el botón + para crear el primero.'
        : `${nombre} aún no publicó reportes.`,
  },
  reposts: {
    clave: 'reposts',
    titulo: 'Reposts',
    icono: 'repeat-outline',
    cargar: (uid) => getRepostsDe(uid),
    pertenece: (r, uid) => r.repostedBy.includes(uid),
    vacio: (propio, nombre) =>
      propio ? 'Aún no repostaste ningún reporte.' : `${nombre} aún no reposteó reportes.`,
  },
  // Likes y Guardados son privados: solo existen en el perfil propio
  likes: {
    clave: 'likes',
    titulo: 'Likes',
    icono: 'heart-outline',
    cargar: (uid) => getLikesDe(uid),
    pertenece: (r, uid) => r.likedBy.includes(uid),
    vacio: () => 'Aún no le diste like a ningún reporte.',
  },
  guardados: {
    clave: 'guardados',
    titulo: 'Guardados',
    icono: 'bookmark-outline',
    cargar: () => getReportesGuardados(),
    pertenece: (r, _uid, guardados) => guardados.includes(String(r.id)),
    vacio: () => 'Aún no tienes guardados. Toca el marcador de un reporte para guardarlo aquí.',
  },
};

const SIN_CARGAR = { estado: 'cargando', ids: [] };

// Carga la pestaña activa al enfocar la pantalla o al cambiar de pestaña. La primera
// carga muestra el indicador; las siguientes actualizan sin vaciar la lista.
// Devuelve el estado ('cargando' | 'error' | 'listo'), la lista y cargar para Reintentar
export function usePestanasPerfil(uid, activa) {
  const dispatch = useDispatch();
  const mapaReportes = useSelector(selectMapaReportes);
  const guardados = useSelector(selectGuardados);
  const [datos, setDatos] = useState({}); // { [clave]: { estado, ids } }
  const datosRef = useRef(datos);
  datosRef.current = datos;

  const cargar = useCallback(
    async (clave) => {
      if (!uid) return;
      const previo = datosRef.current[clave];
      if (!previo || previo.estado === 'error') {
        setDatos((d) => ({ ...d, [clave]: SIN_CARGAR }));
      }
      try {
        const reportes = await PESTANAS[clave].cargar(uid);
        dispatch(reportesRecibidos(reportes));
        setDatos((d) => ({
          ...d,
          [clave]: { estado: 'listo', ids: reportes.map((r) => String(r.id)) },
        }));
      } catch (error) {
        console.log(`Error al cargar ${clave}:`, error?.code ?? error);
        if (!previo || previo.estado !== 'listo') {
          setDatos((d) => ({ ...d, [clave]: { estado: 'error', ids: [] } }));
        }
      }
    },
    [dispatch, uid]
  );

  useFocusEffect(
    useCallback(() => {
      cargar(activa);
    }, [cargar, activa])
  );

  const actual = datos[activa] ?? SIN_CARGAR;
  const pestana = PESTANAS[activa];

  const lista = useMemo(
    () =>
      actual.ids
        .map((id) => mapaReportes.get(id))
        .filter((r) => r && pestana.pertenece(r, uid, guardados)),
    [actual.ids, mapaReportes, pestana, uid, guardados]
  );

  return { estado: actual.estado, lista, recargar: () => cargar(activa) };
}
