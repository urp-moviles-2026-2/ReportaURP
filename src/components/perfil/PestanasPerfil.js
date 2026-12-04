import { View, Pressable, Text, StyleSheet, useWindowDimensions } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, spacing } from '../../theme';

// Ancho por pestaña desde el que entra el icono junto al texto sin apretarse
const ANCHO_CON_ICONO = 104;

// Fila de pestañas con icono, subrayada la activa como en X. pestanas: [{ clave, titulo, icono }]
// Es una fila fija de ancho repartido y no un ScrollView horizontal: las pestañas
// principales se cambian deslizando (material top tabs) y en Android el pager no deja
// desplazar un scroll horizontal anidado. En pantallas angostas se ocultan los iconos
// y el texto se achica para que siempre quepan las cuatro
export default function PestanasPerfil({ pestanas, activa, onCambiar }) {
  const { width } = useWindowDimensions();
  const conIcono = width / pestanas.length >= ANCHO_CON_ICONO;

  return (
    <View style={styles.fila} accessibilityRole="tablist">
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
            {conIcono ? <Ionicons name={p.icono} size={16} color={color} /> : null}
            <Text
              style={[styles.texto, { color }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {p.titulo}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.bgCard,
  },
  pestana: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm + 4,
    borderBottomWidth: 3,
    borderBottomColor: colors.transparent,
  },
  pestanaActiva: {
    borderBottomColor: colors.primary,
  },
  texto: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '700',
  },
});
