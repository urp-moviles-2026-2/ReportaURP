import { View, Text, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, typography, spacing, common } from '../../theme';

// Lo que se ve en una pestaña sin reportes: cargando, error con Reintentar o vacío
export default function EstadoPestana({ estado, icono, mensajeVacio, onReintentar }) {
  if (estado === 'cargando') {
    return <ActivityIndicator color={colors.primary} style={styles.cargando} />;
  }

  if (estado === 'error') {
    return (
      <View style={styles.mensaje}>
        <Ionicons name="cloud-offline-outline" size={36} color={colors.textTertiary} />
        <Text style={[typography.body, styles.texto]}>No se pudo cargar. Revisa tu conexión.</Text>
        <Pressable style={[common.btnPrimary, styles.reintentar]} onPress={onReintentar}>
          <Text style={common.btnPrimaryText}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.mensaje}>
      <Ionicons name={icono} size={36} color={colors.textTertiary} />
      <Text style={[typography.body, styles.texto]}>{mensajeVacio}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cargando: {
    marginTop: spacing.xl,
  },
  mensaje: {
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  texto: {
    textAlign: 'center',
    color: colors.textSecondary,
  },
  reintentar: {
    paddingHorizontal: spacing.lg,
  },
});
