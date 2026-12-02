import { ScrollView, Pressable, Text, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, spacing } from '../../theme';

// Fila de pestañas con icono, subrayada la activa como en X. Se desplaza de lado si
// no entra en pantallas angostas. pestanas: [{ clave, titulo, icono }]
export default function PestanasPerfil({ pestanas, activa, onCambiar }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.fila}
      contentContainerStyle={styles.contenido}
    >
      {pestanas.map((p) => {
        const esActiva = p.clave === activa;
        const color = esActiva ? colors.textPrimary : colors.textTertiary;
        return (
          <Pressable
            key={p.clave}
            style={[styles.pestana, esActiva && styles.pestanaActiva]}
            onPress={() => onCambiar(p.clave)}
            accessibilityRole="tab"
            accessibilityState={{ selected: esActiva }}
          >
            <Ionicons name={p.icono} size={16} color={color} />
            <Text style={[styles.texto, { color }]}>{p.titulo}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexGrow: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.bgCard,
  },
  contenido: {
    paddingHorizontal: spacing.sm,
  },
  pestana: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderBottomWidth: 3,
    borderBottomColor: colors.transparent,
  },
  pestanaActiva: {
    borderBottomColor: colors.primary,
  },
  texto: {
    fontSize: 14,
    fontWeight: '700',
  },
});
