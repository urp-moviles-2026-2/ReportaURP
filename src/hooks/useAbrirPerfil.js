import { useCallback } from 'react';
import { useNavigation, StackActions } from '@react-navigation/native';
import { useSesion } from '../context/SesionContext';

// Abre el perfil del autor de un reporte o comentario. El propio va a la pestaña
// Perfil (con pop, para volver a las pestañas en vez de apilar otra copia); el de otra
// cuenta, a PerfilUsuario con push, para encadenar perfiles y volver uno por uno
export function useAbrirPerfil() {
  const navigation = useNavigation();
  const { usuario } = useSesion();

  return useCallback(
    ({ uid, nombre, handle, avatar, ejemplo = false }) => {
      if (uid && uid === usuario?.id) {
        navigation.navigate('Main', { screen: 'PerfilTab' }, { pop: true });
        return;
      }
      navigation.dispatch(
        StackActions.push('PerfilUsuario', { uid, nombre, handle, avatar, ejemplo })
      );
    },
    [navigation, usuario?.id]
  );
}

// Datos del autor tal como los guarda el store para cada reporte
export const autorDeReporte = (reporte) => ({
  uid: reporte.userId,
  nombre: reporte.author,
  handle: reporte.username,
  avatar: reporte.avatar,
  ejemplo: Boolean(reporte.ejemplo),
});
