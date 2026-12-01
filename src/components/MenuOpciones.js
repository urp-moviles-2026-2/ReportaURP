import { Modal, View, Text, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, typography, spacing, radius } from '../theme';

// Hoja de opciones que sube desde abajo, como el menú "..." de X.
// opciones: [{ etiqueta, icono, destructiva, onPress }]
export default function MenuOpciones({ visible, onClose, opciones }) {
  const insets = useSafeAreaInsets();

  const elegir = (opcion) => {
    onClose();
    opcion.onPress();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.fondo} onPress={onClose} accessibilityLabel="Cerrar menú">
        <Pressable style={[styles.hoja, { paddingBottom: spacing.md + insets.bottom }]}>
          <View style={styles.asa} />
          {opciones.map((opcion) => {
            const color = opcion.destructiva ? colors.danger : colors.textPrimary;
            return (
              <Pressable
                key={opcion.etiqueta}
                style={styles.opcion}
                onPress={() => elegir(opcion)}
                accessibilityRole="button"
              >
                <Ionicons name={opcion.icono} size={20} color={color} />
                <Text style={[typography.label, { color }]}>{opcion.etiqueta}</Text>
              </Pressable>
            );
          })}
          <Pressable style={styles.cancelar} onPress={onClose} accessibilityRole="button">
            <Text style={typography.label}>Cancelar</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.bgOverlay,
  },
  hoja: {
    backgroundColor: colors.bgCard,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  asa: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    marginBottom: spacing.sm,
  },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  cancelar: {
    alignItems: 'center',
    paddingVertical: spacing.sm + 4,
    marginTop: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
