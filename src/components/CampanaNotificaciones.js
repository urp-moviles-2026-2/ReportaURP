import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useSelector } from 'react-redux';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '../theme';
import { selectNoLeidas } from '../store/notificacionesSlice';

// Campana del header de Inicio con el número de no leídas: oculto si es 0 y "9+" si
// pasa de 9. Solo lee el store; InicioScreen recarga la bandeja al enfocarse
export default function CampanaNotificaciones({ onPress }) {
  const total = useSelector(selectNoLeidas).length;
  const etiqueta = total > 9 ? '9+' : String(total);

  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={total > 0 ? `Notificaciones, ${total} sin leer` : 'Notificaciones'}
    >
      <Ionicons name="notifications-outline" size={22} color={colors.textPrimary} />
      {total > 0 ? (
        <View style={styles.burbuja}>
          <Text style={styles.numero}>{etiqueta}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  burbuja: {
    position: 'absolute',
    top: -5,
    right: -8,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.bgCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numero: {
    color: colors.textInverse,
    fontSize: 10,
    fontWeight: '700',
  },
});
