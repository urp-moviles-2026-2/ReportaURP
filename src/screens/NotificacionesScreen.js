import { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Alert,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect, StackActions } from '@react-navigation/native';
import { useDispatch } from 'react-redux';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, typography, spacing, radius, common } from '../theme';
import { useNotificaciones } from '../hooks/useNotificaciones';
import { getReporte } from '../services/reportes';
import { reportesRecibidos } from '../store/reportesSlice';
import { tiempoRelativo } from '../utils/fecha';

// Icono y color de cada tipo
const ICONOS = {
  like: { nombre: 'heart', color: colors.danger },
  repost: { nombre: 'repeat', color: colors.primary },
  comentario: { nombre: 'chatbubble', color: colors.status.inProgress },
};

// "Ana le dio like a tu reporte «título»", "Ana reposteó…", "Ana comentó: «texto»"
function frase(n) {
  if (n.tipo === 'like') return ` le dio like a tu reporte «${n.reporteTitulo}»`;
  if (n.tipo === 'repost') return ` reposteó tu reporte «${n.reporteTitulo}»`;
  return ` comentó: «${n.texto}»`;
}

export default function NotificacionesScreen() {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const { items, estado, noLeidas, cargar, reintentar, marcarLeida, marcarTodas } =
    useNotificaciones();
  const [refrescando, setRefrescando] = useState(false);
  const [abriendo, setAbriendo] = useState(null); // id de la notificación que se abre

  // Al entrar y al volver de un reporte
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  const refrescar = async () => {
    setRefrescando(true);
    await cargar();
    setRefrescando(false);
  };

  // El Detalle lee del store: se trae el reporte de Firestore (puede no estar entre los
  // cargados) y se apila la ruta Reporte para volver aquí
  const abrir = async (n) => {
    if (abriendo) return;
    if (!n.leida) marcarLeida(n.id);
    setAbriendo(n.id);
    try {
      const reporte = await getReporte(n.reporteId);
      if (!reporte) {
        Alert.alert('Este reporte ya no existe', 'Su autor lo eliminó.');
        return;
      }
      dispatch(reportesRecibidos([reporte]));
      navigation.dispatch(StackActions.push('Reporte', { id: reporte.id }));
    } catch (error) {
      console.log('Error al abrir el reporte:', error?.code ?? error);
      Alert.alert('No se pudo abrir el reporte', 'Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setAbriendo(null);
    }
  };

  if (estado === 'cargando') {
    return (
      <View style={common.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (estado === 'error') {
    return (
      <View style={[common.centered, styles.mensaje]}>
        <Ionicons name="cloud-offline-outline" size={40} color={colors.textTertiary} />
        <Text style={[typography.body, styles.textoCentrado]}>
          No se pudieron cargar tus notificaciones. Revisa tu conexión.
        </Text>
        <Pressable style={[common.btnPrimary, styles.reintentar]} onPress={reintentar}>
          <Text style={common.btnPrimaryText}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }

  const renderItem = ({ item }) => {
    const icono = ICONOS[item.tipo] ?? ICONOS.comentario;
    return (
      <Pressable
        style={styles.fila}
        onPress={() => abrir(item)}
        accessibilityRole="button"
        accessibilityLabel={`${item.leida ? '' : 'Sin leer. '}${item.actorNombre}${frase(item)}`}
      >
        <View style={[styles.icono, { backgroundColor: `${icono.color}1A` }]}>
          <Ionicons name={icono.nombre} size={18} color={icono.color} />
        </View>
        <View style={styles.textos}>
          <Text style={typography.body} numberOfLines={3}>
            <Text style={styles.actor}>{item.actorNombre}</Text>
            {frase(item)}
          </Text>
          <Text style={[typography.caption, styles.tiempo]}>{tiempoRelativo(item.creadoEn)}</Text>
        </View>
        {abriendo === item.id ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : !item.leida ? (
          <View style={styles.punto} />
        ) : null}
      </Pressable>
    );
  };

  return (
    <View style={common.screen}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={refrescar}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          items.length > 0 ? (
            <View style={styles.cabecera}>
              <Text style={typography.caption}>
                {noLeidas > 0 ? `${noLeidas} sin leer` : 'Todo leído'}
              </Text>
              <Pressable
                onPress={marcarTodas}
                disabled={noLeidas === 0}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityState={{ disabled: noLeidas === 0 }}
              >
                <Text style={[styles.marcarTodas, noLeidas === 0 && styles.marcarTodasOff]}>
                  Marcar todas como leídas
                </Text>
              </Pressable>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.mensaje}>
            <Ionicons name="notifications-off-outline" size={40} color={colors.textTertiary} />
            <Text style={[typography.body, styles.textoCentrado]}>
              Aún no tienes notificaciones
            </Text>
            <Text style={[typography.caption, styles.textoCentrado]}>
              Aquí verás cuando alguien le dé like, repostee o comente tus reportes.
            </Text>
          </View>
        }
        contentContainerStyle={{
          flexGrow: 1,
          paddingBottom: insets.bottom + spacing.lg,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        }}
        ItemSeparatorComponent={() => <View style={styles.separador} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  marcarTodas: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  marcarTodasOff: {
    color: colors.textTertiary,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    backgroundColor: colors.bgCard,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  icono: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: {
    flex: 1,
  },
  actor: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  tiempo: {
    marginTop: 2,
  },
  punto: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.primary,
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
