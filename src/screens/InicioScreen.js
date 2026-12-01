import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Alert,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, typography, spacing, radius, common } from '../theme';
import { getFeedColumns } from '../utils/breakpoints';
import { selectReportes, alternarLike, feedCargado } from '../store/reportesSlice';
import { getFeedReportes } from '../services/reportes';
import { useSesion } from '../context/SesionContext';
import { tiempoDe } from '../utils/fecha';
import { useEliminarReporte } from '../hooks/useEliminarReporte';
import MenuOpciones from '../components/MenuOpciones';

export default function InicioScreen() {
  const navigation = useNavigation();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const columns = getFeedColumns(width);
  const posts = useSelector(selectReportes);
  const dispatch = useDispatch();
  const [activeTab, setActiveTab] = useState('paraTi');
  const { usuario } = useSesion();
  const uid = usuario?.id;
  const [estado, setEstado] = useState('cargando'); // 'cargando' | 'error' | 'listo'
  const [refrescando, setRefrescando] = useState(false);
  const yaCargoRef = useRef(false);
  const eliminar = useEliminarReporte();
  const [idMenu, setIdMenu] = useState(null); // reporte con el menú "..." abierto

  // Feed compartido: los últimos reportes de todas las cuentas
  const cargar = useCallback(async () => {
    try {
      dispatch(feedCargado(await getFeedReportes(), uid));
      yaCargoRef.current = true;
      setEstado('listo');
    } catch (error) {
      console.log('Error al cargar el feed:', error?.code ?? error);
      // Si ya había un feed en pantalla se conserva y solo se avisa
      if (yaCargoRef.current) {
        Alert.alert('No se pudo actualizar', 'Revisa tu conexión e inténtalo de nuevo.');
      } else {
        setEstado('error');
      }
    }
  }, [dispatch, uid]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const reintentar = () => {
    setEstado('cargando');
    cargar();
  };

  const refrescar = async () => {
    setRefrescando(true);
    await cargar();
    setRefrescando(false);
  };

  const soloEjemplos = posts.length > 0 && posts.every((p) => p.ejemplo);

  const renderPost = ({ item }) => (
    <Pressable
      style={[styles.postCard, { maxWidth: `${100 / columns}%` }]}
      onPress={() => navigation.navigate('DetalleReporte', { id: item.id })}
    >
      <View style={common.row}>
        {typeof item.avatar === 'string' && item.avatar.startsWith('http') ? (
          <Image source={{ uri: item.avatar }} style={styles.avatarImg} />
        ) : (
          <View style={[common.avatarSm, { backgroundColor: '#B8E2F2' }]}>
            <Text style={{ fontWeight: '700', color: '#1B6B93', fontSize: 12 }}>{item.avatar}</Text>
          </View>
        )}

        <View style={{ marginLeft: spacing.sm, flex: 1 }}>
          <View style={common.row}>
            <Text style={typography.label}>{item.author}</Text>
            {item.verified && (
              <Ionicons name="checkmark-circle" size={15} color="#2196F3" style={{ marginLeft: 4 }} />
            )}
            <Text style={[typography.caption, { marginLeft: 6 }]}>
              {item.username} · {tiempoDe(item)}
            </Text>
          </View>
        </View>

        {/* Solo el autor ve el menú; los reportes de ejemplo no tienen userId */}
        {item.userId && item.userId === uid ? (
          <Pressable
            onPress={() => setIdMenu(item.id)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Más opciones"
          >
            <Ionicons name="ellipsis-horizontal" size={16} color={colors.textTertiary} />
          </Pressable>
        ) : null}
      </View>

      <Text style={[typography.body, { marginTop: spacing.sm }]}>{item.text}</Text>

      {!item.image && item.location ? (
        <View style={[common.row, styles.locationLine]}>
          <Ionicons name="location-outline" size={14} color={colors.textSecondary} />
          <Text style={styles.locationLineText}>{item.location}</Text>
        </View>
      ) : null}

      {item.image && (
        <View style={styles.imageContainer}>
          <Image source={{ uri: item.image }} style={styles.postImage} />
          {item.location && (
            <View style={styles.locationBadge}>
              <Text style={styles.locationText}>{item.location}</Text>
            </View>
          )}
        </View>
      )}

      {/* Botones de acción (Comentar, Repost, Like, Guardar, Compartir) */}
      <View style={[common.rowBetween, { marginTop: spacing.md, paddingHorizontal: spacing.xs }]}>
        <Pressable
          style={common.row}
          hitSlop={8}
          onPress={() => navigation.navigate('DetalleReporte', { id: item.id })}
        >
          <Ionicons name="chatbubble-outline" size={18} color={colors.textSecondary} />
          <Text style={[typography.caption, { marginLeft: 6 }]}>{item.comments}</Text>
        </Pressable>

        <Pressable style={common.row} hitSlop={8}>
          <Ionicons name="repeat-outline" size={19} color={colors.textSecondary} />
          <Text style={[typography.caption, { marginLeft: 6 }]}>{item.reposts}</Text>
        </Pressable>

        <Pressable style={common.row} hitSlop={8} onPress={() => dispatch(alternarLike(item.id))}>
          <Ionicons
            name={item.liked ? 'heart' : 'heart-outline'}
            size={19}
            color={item.liked ? '#E53935' : colors.textSecondary}
          />
          <Text
            style={[
              typography.caption,
              { marginLeft: 6, color: item.liked ? '#E53935' : colors.textSecondary },
            ]}
          >
            {item.likes}
          </Text>
        </Pressable>

        <Pressable hitSlop={8}>
          <Ionicons name="bookmark-outline" size={18} color={colors.textSecondary} />
        </Pressable>

        <Pressable hitSlop={8} onPress={() => console.log('compartir', item.id)}>
          <Ionicons name="share-outline" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>
    </Pressable>
  );

  return (
    <View style={common.screen}>
      {/* Tabs superiores sutiles "Para ti" / "Siguiendo" */}
      <View style={styles.topTabs}>
        <Pressable
          style={[styles.topTabBtn, activeTab === 'paraTi' && styles.topTabBtnActive]}
          onPress={() => setActiveTab('paraTi')}
        >
          <Text
            style={[
              styles.topTabText,
              activeTab === 'paraTi' ? styles.topTabTextActive : styles.topTabTextInactive,
            ]}
          >
            Para ti
          </Text>
        </Pressable>

        <Pressable
          style={[styles.topTabBtn, activeTab === 'siguiendo' && styles.topTabBtnActive]}
          onPress={() => setActiveTab('siguiendo')}
        >
          <Text
            style={[
              styles.topTabText,
              activeTab === 'siguiendo' ? styles.topTabTextActive : styles.topTabTextInactive,
            ]}
          >
            Siguiendo
          </Text>
        </Pressable>
      </View>

      {estado === 'cargando' ? (
        <View style={common.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : estado === 'error' ? (
        <View style={[common.centered, styles.mensaje]}>
          <Ionicons name="cloud-offline-outline" size={40} color={colors.textTertiary} />
          <Text style={[typography.body, styles.textoCentrado]}>
            No se pudo cargar el feed. Revisa tu conexión.
          </Text>
          <Pressable style={[common.btnPrimary, styles.reintentar]} onPress={reintentar}>
            <Text style={common.btnPrimaryText}>Reintentar</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          key={columns}
          data={posts}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderPost}
          numColumns={columns}
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={refrescar}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            soloEjemplos ? (
              <View style={styles.avisoEjemplos}>
                <Text style={typography.bodySmall}>
                  Aún no hay reportes del campus. Estos son ejemplos; publica el primero con el
                  botón +.
                </Text>
              </View>
            ) : null
          }
          contentContainerStyle={[
            styles.listContent,
            { paddingLeft: insets.left, paddingRight: insets.right },
          ]}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}

      <MenuOpciones
        visible={idMenu !== null}
        onClose={() => setIdMenu(null)}
        opciones={[
          {
            etiqueta: 'Eliminar reporte',
            icono: 'trash-outline',
            destructiva: true,
            onPress: () => eliminar(idMenu),
          },
        ]}
      />

      {/* Botón flotante '+' en la esquina inferior derecha */}
      <Pressable
        style={[styles.fab, { marginRight: insets.right }]}
        onPress={() => navigation.navigate('NuevoReporte')}
        hitSlop={10}
      >
        <Ionicons name="add" size={26} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  topTabs: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.bgCard,
  },
  topTabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm + 4,
  },
  topTabBtnActive: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
  },
  topTabText: {
    fontSize: 15,
    fontWeight: '600',
  },
  topTabTextActive: {
    color: colors.textPrimary,
  },
  topTabTextInactive: {
    color: colors.textTertiary,
  },
  listContent: {
    paddingBottom: spacing.xxl * 2,
  },
  mensaje: {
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
  avisoEjemplos: {
    backgroundColor: colors.secondaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  postCard: {
    flex: 1,
    backgroundColor: colors.bgCard,
    padding: spacing.md,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderLight,
  },
  avatarImg: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
  },
  imageContainer: {
    marginTop: spacing.sm,
    borderRadius: radius.md,
    overflow: 'hidden',
    position: 'relative',
  },
  postImage: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radius.md,
  },
  locationLine: {
    marginTop: spacing.sm,
    gap: 4,
  },
  locationLineText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  locationBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  locationText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#1E1E1E',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 6,
  },
});