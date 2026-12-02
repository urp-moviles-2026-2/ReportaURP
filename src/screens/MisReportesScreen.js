import { useCallback, useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, typography, spacing, common } from '../theme';
import { getMisReportes } from '../services/reportes';
import TextoReporte from '../components/TextoReporte';

const capitalizar = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

const formatearFecha = (iso) =>
  new Date(iso).toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' });

// Recurso protegido: se pide al servidor y las reglas de Firestore solo
// devuelven los reportes cuyo userId es el del usuario de la sesión
export default function MisReportesScreen() {
  const insets = useSafeAreaInsets();
  const [estado, setEstado] = useState('cargando'); // 'cargando' | 'error' | 'listo'
  const [reportes, setReportes] = useState([]);

  const cargar = useCallback(async () => {
    setEstado('cargando');
    try {
      setReportes(await getMisReportes());
      setEstado('listo');
    } catch (error) {
      console.log('Error al cargar mis reportes:', error?.code ?? error);
      setEstado('error');
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  if (estado === 'cargando') {
    return (
      <View style={[common.screen, common.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (estado === 'error') {
    return (
      <View style={[common.screen, common.centered, styles.mensaje]}>
        <Ionicons name="cloud-offline-outline" size={40} color={colors.textTertiary} />
        <Text style={[typography.body, styles.textoCentrado]}>
          No se pudieron cargar tus reportes. Revisa tu conexión.
        </Text>
        <Pressable style={[common.btnPrimary, styles.reintentar]} onPress={cargar}>
          <Text style={common.btnPrimaryText}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={common.rowBetween}>
        <Text style={typography.caption}>{formatearFecha(item.creadoEn)}</Text>
        {item.categoria ? (
          <View style={[common.badge, { backgroundColor: colors.primaryLight }]}>
            <Text style={[typography.caption, styles.categoria]}>
              {capitalizar(item.categoria)}
            </Text>
          </View>
        ) : null}
      </View>

      <TextoReporte texto={item.text} style={{ marginTop: spacing.sm }} />

      {item.location ? (
        <View style={[common.row, styles.ubicacion]}>
          <Ionicons name="location-outline" size={15} color={colors.textSecondary} />
          <Text style={typography.bodySmall}>{item.location}</Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <FlatList
      style={common.screen}
      data={reportes}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      ItemSeparatorComponent={() => <View style={styles.separador} />}
      ListEmptyComponent={
        <View style={styles.mensaje}>
          <Ionicons name="document-text-outline" size={40} color={colors.textTertiary} />
          <Text style={[typography.body, styles.textoCentrado]}>Aún no publicaste reportes</Text>
        </View>
      }
      contentContainerStyle={{
        paddingBottom: insets.bottom + spacing.md,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.bgCard,
    padding: spacing.md,
  },
  categoria: {
    color: colors.primary,
    fontWeight: '700',
  },
  ubicacion: {
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  separador: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderLight,
  },
  mensaje: {
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  textoCentrado: {
    textAlign: 'center',
    color: colors.textSecondary,
  },
  reintentar: {
    paddingHorizontal: spacing.lg,
  },
});
