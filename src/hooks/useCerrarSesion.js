import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { useSesion } from '../context/SesionContext';
import { reiniciarReportes } from '../store/reportesSlice';

// Cierra la sesión en Firebase y borra del store lo que publicó este usuario,
// para que la siguiente cuenta que entre no vea nada de la anterior
export function useCerrarSesion() {
  const { cerrarSesion } = useSesion();
  const dispatch = useDispatch();

  return useCallback(async () => {
    await cerrarSesion();
    dispatch(reiniciarReportes());
  }, [cerrarSesion, dispatch]);
}
