import { useCallback } from 'react';
import { Alert } from 'react-native';
import { useDispatch } from 'react-redux';
import { borrarReporte } from '../services/reportes';
import { eliminarReporte } from '../store/reportesSlice';

// Pide confirmación, borra en Firestore y, solo si sale bien, lo quita del store.
// antesDeQuitar: para el Detalle, que vuelve atrás antes de que el reporte desaparezca
export function useEliminarReporte() {
  const dispatch = useDispatch();

  return useCallback(
    (id, { antesDeQuitar } = {}) => {
      const borrar = async () => {
        try {
          await borrarReporte(id);
          antesDeQuitar?.();
          dispatch(eliminarReporte(id));
        } catch (error) {
          console.log('Error al eliminar reporte:', error?.code ?? error);
          Alert.alert('No se pudo eliminar', 'Revisa tu conexión e inténtalo de nuevo.');
        }
      };

      Alert.alert('Eliminar reporte', 'Se borrará para todos. Esta acción no se puede deshacer.', [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: borrar },
      ]);
    },
    [dispatch]
  );
}
