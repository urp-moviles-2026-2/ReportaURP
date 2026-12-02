import { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  Share,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, typography, spacing, radius, common } from '../theme';
import { useSesion } from '../context/SesionContext';
import { useCerrarSesion } from '../hooks/useCerrarSesion';
import {
  getReportesDe,
  getRepostsDe,
  getLikesDe,
  getReportesGuardados,
} from '../services/reportes';
import { reportesRecibidos, selectMapaReportes, selectGuardados } from '../store/reportesSlice';
import { tiempoDe } from '../utils/fecha';
import { iniciales, handleDe } from '../utils/usuario';
import AccionesReporte from '../components/AccionesReporte';
import MenuOpciones from '../components/MenuOpciones';
import EditarNombreModal from '../components/EditarNombreModal';

// Cada pestaña sabe cómo cargarse y cómo decidir al instante si un reporte sigue
// perteneciendo a ella (por ejemplo, al quitar un like desde la misma lista)
const PESTANAS = [
  {
    clave: 'reportes',
    titulo: 'Reportes',
    icono: 'document-text-outline',
    cargar: (uid) => getReportesDe(uid),
    pertenece: (r, uid) => r.userId === uid,
    vacio: 'Aún no publicaste reportes. Usa el botón + para crear el primero.',
  },
  {
    clave: 'reposts',
    titulo: 'Reposts',
    icono: 'repeat-outline',
    cargar: (uid) => getRepostsDe(uid),
    pertenece: (r, uid) => r.repostedBy.includes(uid),
    vacio: 'Aún no repostaste ningún reporte.',
  },
  {
    clave: 'likes',
    titulo: 'Likes',
    icono: 'heart-outline',
    cargar: (uid) => getLikesDe(uid),
    pertenece: (r, uid) => r.likedBy.includes(uid),
    vacio: 'Aún no le diste like a ningún reporte.',
  },
  {
    clave: 'guardados',
    titulo: 'Guardados',
    icono: 'bookmark-outline',
    cargar: () => getReportesGuardados(),
    pertenece: (r, _uid, guardados) => guardados.includes(String(r.id)),
    vacio: 'Aún no tienes guardados. Toca el marcador de un reporte para guardarlo aquí.',
  },
];

const SIN_CARGAR = { estado: 'cargando', ids: [] };

export default function PerfilScreen() {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { usuario } = useSesion();
  const uid = usuario?.id;
  const cerrarSesion = useCerrarSesion();
  const mapaReportes = useSelector(selectMapaReportes);
  const guardados = useSelector(selectGuardados);

  const [activa, setActiva] = useState('reportes');
  const [datos, setDatos] = useState({}); // { [clave]: { estado, ids } }
  const datosRef = useRef(datos);
  datosRef.current = datos;
  const [menuVisible, setMenuVisible] = useState(false);
  const [editando, setEditando] = useState(false);

  const pestana = PESTANAS.find((p) => p.clave === activa);
  const actual = datos[activa] ?? SIN_CARGAR;

  // La primera carga muestra el indicador; las siguientes (al volver a la pantalla o a
  // la pestaña) actualizan sin vaciar la lista
  const cargar = useCallback(
    async (clave) => {
      if (!uid) return;
      const { cargar: pedir } = PESTANAS.find((p) => p.clave === clave);
      const previo = datosRef.current[clave];
      if (!previo || previo.estado === 'error') {
        setDatos((d) => ({ ...d, [clave]: SIN_CARGAR }));
      }
      try {
        const reportes = await pedir(uid);
        dispatch(reportesRecibidos(reportes));
        setDatos((d) => ({ ...d, [clave]: { estado: 'listo', ids: reportes.map((r) => String(r.id)) } }));
      } catch (error) {
        console.log(`Error al cargar ${clave}:`, error?.code ?? error);
        if (!previo || previo.estado !== 'listo') {
          setDatos((d) => ({ ...d, [clave]: { estado: 'error', ids: [] } }));
        }
      }
    },
    [dispatch, uid]
  );

  useFocusEffect(
    useCallback(() => {
      cargar(activa);
    }, [cargar, activa])
  );

  const lista = useMemo(
    () =>
      actual.ids
        .map((id) => mapaReportes.get(id))
        .filter((r) => r && pestana.pertenece(r, uid, guardados)),
    [actual.ids, mapaReportes, pestana, uid, guardados]
  );

  const confirmarCierre = () =>
    Alert.alert('Cerrar sesión', '¿Seguro que quieres salir de tu cuenta?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir',
        style: 'destructive',
        onPress: () =>
          cerrarSesion().catch(() =>
            Alert.alert('No se pudo cerrar sesión', 'Inténtalo de nuevo.')
          ),
      },
    ]);

  const compartirPerfil = () =>
    Share.share({
      message: `Sigue los reportes de ${usuario?.nombre} (${handleDe(usuario?.correo)}) en Reporta URP, la app para reportar incidencias del campus.`,
    }).catch((error) => console.log('Error al compartir:', error?.message ?? error));

  // DetalleReporte vive dentro de InicioTab
  const abrirDetalle = (id, enfocarComentario = false) =>
    navigation.navigate('InicioTab', {
      screen: 'DetalleReporte',
      params: { id, enfocarComentario },
    });

  const cabecera = (
    <View>
      <View style={[styles.banner, { height: height * 0.15 + insets.top }]}>
        {/* Acciones del header, sobre el banner como en X */}
        <View style={[styles.accionesHeader, { top: insets.top + spacing.sm }]}>
          <Pressable
            style={styles.botonHeader}
            onPress={() => navigation.navigate('Chat')}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Asistente IA"
          >
            <Ionicons name="sparkles-outline" size={18} color={colors.textInverse} />
          </Pressable>
          <Pressable
            style={styles.botonHeader}
            onPress={() => setMenuVisible(true)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Más opciones"
          >
            <Ionicons name="ellipsis-horizontal" size={18} color={colors.textInverse} />
          </Pressable>
        </View>
      </View>

      <View style={styles.profileBody}>
        <View style={[common.rowBetween, { alignItems: 'flex-start' }]}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{iniciales(usuario?.nombre)}</Text>
          </View>
          <View style={styles.buttonsRow}>
            <Pressable style={styles.actionBtn} onPress={() => setEditando(true)}>
              <Text style={styles.actionBtnText}>Editar perfil</Text>
            </Pressable>
            <Pressable
              style={styles.actionBtnIcono}
              onPress={compartirPerfil}
              accessibilityRole="button"
              accessibilityLabel="Compartir perfil"
            >
              <Ionicons name="share-outline" size={18} color={colors.textPrimary} />
            </Pressable>
          </View>
        </View>

        {/* usuario es null un instante al cerrar sesión */}
        <Text style={[typography.h2, { marginTop: spacing.sm }]}>{usuario?.nombre}</Text>
        <Text style={typography.caption}>{handleDe(usuario?.correo)}</Text>
      </View>

      {/* Pestañas: se desplazan de lado si no entran en pantallas angostas */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.pestanas}
        contentContainerStyle={styles.pestanasContenido}
      >
        {PESTANAS.map((p) => {
          const esActiva = p.clave === activa;
          const color = esActiva ? colors.textPrimary : colors.textTertiary;
          return (
            <Pressable
              key={p.clave}
              style={[styles.pestana, esActiva && styles.pestanaActiva]}
              onPress={() => setActiva(p.clave)}
              accessibilityRole="tab"
              accessibilityState={{ selected: esActiva }}
            >
              <Ionicons name={p.icono} size={16} color={color} />
              <Text style={[styles.pestanaTexto, { color }]}>{p.titulo}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  const vacio =
    actual.estado === 'cargando' ? (
      <ActivityIndicator color={colors.primary} style={styles.cargando} />
    ) : actual.estado === 'error' ? (
      <View style={styles.mensaje}>
        <Ionicons name="cloud-offline-outline" size={36} color={colors.textTertiary} />
        <Text style={[typography.body, styles.textoCentrado]}>
          No se pudo cargar. Revisa tu conexión.
        </Text>
        <Pressable style={[common.btnPrimary, styles.reintentar]} onPress={() => cargar(activa)}>
          <Text style={common.btnPrimaryText}>Reintentar</Text>
        </Pressable>
      </View>
    ) : (
      <View style={styles.mensaje}>
        <Ionicons name={pestana.icono} size={36} color={colors.textTertiary} />
        <Text style={[typography.body, styles.textoCentrado]}>{pestana.vacio}</Text>
      </View>
    );

  const renderItem = ({ item }) => (
    <Pressable style={styles.postCard} onPress={() => abrirDetalle(item.id)}>
      <View style={common.row}>
        <View style={[common.avatarSm, { backgroundColor: colors.secondary }]}>
          <Text style={styles.avatarSmText}>{item.avatar}</Text>
        </View>
        <View style={{ marginLeft: spacing.sm, flex: 1 }}>
          <Text style={typography.caption}>
            <Text style={typography.label}>{item.author}</Text> {item.username} · {tiempoDe(item)}
          </Text>
        </View>
      </View>

      <Text style={[typography.body, { marginTop: spacing.sm }]}>{item.text}</Text>

      <AccionesReporte reporte={item} onComentar={() => abrirDetalle(item.id, true)} />
    </Pressable>
  );

  return (
    <View style={common.screen}>
      <FlatList
        data={actual.estado === 'listo' ? lista : []}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={cabecera}
        renderItem={renderItem}
        ListEmptyComponent={vacio}
        contentContainerStyle={[
          styles.listContent,
          { paddingLeft: insets.left, paddingRight: insets.right },
        ]}
        ItemSeparatorComponent={() => <View style={styles.postDivider} />}
      />

      {/* Botón flotante '+' en la esquina inferior derecha */}
      <Pressable
        style={[styles.fab, { marginRight: insets.right }]}
        onPress={() => navigation.navigate('NuevoReporte')}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Nuevo reporte"
      >
        <Ionicons name="add" size={26} color={colors.textInverse} />
      </Pressable>

      <MenuOpciones
        visible={menuVisible}
        onClose={() => setMenuVisible(false)}
        opciones={[
          {
            etiqueta: 'Cerrar sesión',
            icono: 'log-out-outline',
            destructiva: true,
            onPress: confirmarCierre,
          },
        ]}
      />

      <EditarNombreModal
        visible={editando}
        nombreActual={usuario?.nombre}
        onClose={() => setEditando(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.secondary,
  },
  accionesHeader: {
    position: 'absolute',
    right: spacing.md,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  botonHeader: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.bgOverlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingBottom: spacing.xxl * 2,
  },
  profileBody: {
    paddingHorizontal: spacing.md,
    marginTop: -38,
    paddingBottom: spacing.md,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.bgCard,
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textInverse,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 38 + spacing.sm,
  },
  actionBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgCard,
  },
  actionBtnIcono: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  pestanas: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.bgCard,
  },
  pestanasContenido: {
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
  pestanaTexto: {
    fontSize: 14,
    fontWeight: '700',
  },
  cargando: {
    marginTop: spacing.xl,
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
  postCard: {
    backgroundColor: colors.bgCard,
    padding: spacing.md,
  },
  avatarSmText: {
    fontWeight: '700',
    color: colors.textInverse,
    fontSize: 12,
  },
  postDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderLight,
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
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 6,
  },
});
