import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialTopTabBar } from '@react-navigation/material-top-tabs';
import { colors } from '../theme';

// Barra de las pestañas principales, abajo. Material top tabs no reserva el área segura
// inferior (gestos de iPhone y Android), así que se suma aquí. Mantiene el aspecto de la
// antigua barra inferior: fondo de tarjeta y borde fino arriba
export default function BarraPestanas(props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.contenedor, { paddingBottom: insets.bottom }]}>
      <MaterialTopTabBar {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    backgroundColor: colors.bgCard,
    borderTopColor: colors.borderLight,
    borderTopWidth: 1,
  },
});
