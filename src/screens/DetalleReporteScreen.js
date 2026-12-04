import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  ActivityIndicator,
  Alert,
  Linking,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHeaderHeight } from '@react-navigation/elements';
import { useDispatch, useSelector } from 'react-redux';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, typography, spacing, radius, common } from '../theme';
import {
  selectReportePorId,
  selectComentariosLocales,
  sumarComentarios,
  comentarioLocalAgregado,
} from '../store/reportesSlice';
import { getComentarios, crearComentario } from '../services/reportes';
import { useSesion } from '../context/SesionContext';
import { tiempoDe, tiempoRelativo } from '../utils/fecha';
import { iniciales, handleDe } from '../utils/usuario';
import { useEliminarReporte } from '../hooks/useEliminarReporte';
import { compartirReporte, useAccionesReporte } from '../hooks/useAccionesReporte';
import { useAbrirPerfil, autorDeReporte } from '../hooks/useAbrirPerfil';
import { useTecladoVisible } from '../hooks/useTecladoVisible';
import MenuOpciones from '../components/MenuOpciones';
import AccionesReporte from '../components/AccionesReporte';
import TextoReporte from '../components/TextoReporte';

const MAX_COMENTARIO = 280;

const capitalizar = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

export default function DetalleReporteScreen() {
  const route = useRoute();
  const id = route.params?.id;
  const enfocarComentario = route.params?.enfocarComentario;
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const tecladoVisible = useTecladoVisible();
  const abrirPerfil = useAbrirPerfil();
  // Dentro de Inicio la barra de pestañas cubre la zona segura; en la ruta Reporte
  // (sobre un perfil de otro usuario) no hay pestañas y la caja necesita ese margen
  const margenInferior = route.name === 'Reporte' && !tecladoVisible ? insets.bottom : 0;
  const { width, height } = useWindowDimensions();
  const reporte = useSelector(selectReportePorId(id));
  const comentariosLocales = useSelector(selectComentariosLocales(id));
  const { usuario } = useSesion();
  const eliminar = useEliminarReporte();
  const { notificarComentario } = useAccionesReporte();
  const [menuVisible, setMenuVisible] = useState(false);
  const inputRef = useRef(null);
  const scrollRef = useRef(null);

  const esEjemplo = Boolean(reporte?.ejemplo);
  // Los reportes de ejemplo no tienen userId, así que nunca son del usuario
  const esMio = Boolean(usuario && reporte?.userId) && reporte.userId === usuario.id;

  const [comentarios, setComentarios] = useState([]);
  const [estadoComentarios, setEstadoComentarios] = useState(esEjemplo ? 'listo' : 'cargando');
  const [texto, setTexto] = useState('');

  useEffect(() => {
    navigation.setOptions({
      title: 'Reporte',
      headerRight: () =>
        reporte ? (
          <View style={[common.row, { gap: spacing.md }]}>
            <Pressable
              onPress={() => compartirReporte(reporte)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Compartir"
            >
              <Ionicons name="share-outline" size={22} color={colors.textPrimary} />
            </Pressable>
            {esMio ? (
              <Pressable
                onPress={() => setMenuVisible(true)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Más opciones"
              >
                <Ionicons name="ellipsis-horizontal" size={22} color={colors.textPrimary} />
              </Pressable>
            ) : null}
          </View>
        ) : null,
    });
  }, [navigation, reporte, esMio]);

  const cargarComentarios = useCallback(async () => {
    setEstadoComentarios('cargando');
    try {
      setComentarios(await getComentarios(id));
      setEstadoComentarios('listo');
    } catch (error) {
      console.log('Error al cargar comentarios:', error?.code ?? error);
      setEstadoComentarios('error');
    }
  }, [id]);

  useEffect(() => {
    if (!esEjemplo) cargarComentarios();
  }, [esEjemplo, cargarComentarios]);

  // Desde el icono de comentar: el teclado se abre cuando termina la animación de entrada
  useEffect(() => {
    if (!enfocarComentario) return undefined;
    return navigation.addListener('transitionEnd', () => inputRef.current?.focus());
  }, [navigation, enfocarComentario]);

  if (!reporte) {
    return (
      <View style={[common.centered, styles.container]}>
        <Text style={typography.body}>Este reporte ya no existe</Text>
      </View>
    );
  }

  const avatarEsUrl = typeof reporte.avatar === 'string' && reporte.avatar.startsWith('http');
  const lista = esEjemplo ? comentariosLocales : comentarios;

  const tieneCoordenadas = typeof reporte.lat === 'number' && typeof reporte.lng === 'number';
  // Con la URL universal de Google Maps el sistema elige la app de mapas o el navegador
  const abrirMapa = () =>
    Linking.openURL(
      `https://www.google.com/maps/search/?api=1&query=${reporte.lat},${reporte.lng}`
    ).catch(() => Alert.alert('No se pudo abrir el mapa', 'Inténtalo de nuevo.'));
  const abrirAutorDe = (comentario) =>
    abrirPerfil({
      uid: comentario.userId,
      nombre: comentario.autorNombre,
      handle: comentario.autorHandle,
    });
  const puedeComentar = texto.trim().length > 0;

  // Optimista: el comentario aparece al instante y se retira si Firestore lo rechaza
  const comentar = async () => {
    const limpio = texto.trim();
    if (!limpio) return;
    const temporal = {
      id: `temporal-${Date.now()}`,
      userId: usuario.id,
      autorNombre: usuario.nombre,
      autorHandle: handleDe(usuario.correo),
      texto: limpio,
      creadoEn: new Date().toISOString(),
    };
    setTexto('');
    dispatch(sumarComentarios({ id: reporte.id, cambio: 1 }));
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);

    if (esEjemplo) {
      dispatch(comentarioLocalAgregado({ reporteId: reporte.id, comentario: temporal }));
      return;
    }

    setComentarios((previos) => [...previos, temporal]);
    try {
      const guardado = await crearComentario(reporte.id, limpio, usuario);
      setComentarios((previos) => previos.map((c) => (c.id === temporal.id ? guardado : c)));
    } catch (error) {
      console.log('Error al comentar:', error?.code ?? error);
      setComentarios((previos) => previos.filter((c) => c.id !== temporal.id));
      dispatch(sumarComentarios({ id: reporte.id, cambio: -1 }));
      setTexto(limpio);
      Alert.alert('No se pudo publicar tu comentario', 'Revisa tu conexión e inténtalo de nuevo.');
      return;
    }
    // Fuera del try: si la notificación falla, el comentario ya publicado no se toca
    notificarComentario(reporte, limpio);
  };

  // Se vuelve antes de quitarlo del store para no mostrar el aviso de "ya no existe"
  const opcionesMenu = [
    {
      etiqueta: 'Eliminar reporte',
      icono: 'trash-outline',
      destructiva: true,
      onPress: () => eliminar(reporte.id, { antesDeQuitar: () => navigation.goBack() }),
    },
  ];

  return (
    <KeyboardAvoidingView
      style={common.screen}
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
    >
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Autor: toca la foto o el nombre para abrir su perfil */}
        <View style={common.row}>
          <Pressable
            style={[common.row, { flex: 1 }]}
            onPress={() => abrirPerfil(autorDeReporte(reporte))}
            accessibilityRole="button"
            accessibilityLabel={`Perfil de ${reporte.author}`}
          >
            {avatarEsUrl ? (
              <Image source={{ uri: reporte.avatar }} style={styles.avatarImg} />
            ) : (
              <View style={[common.avatarMd, { backgroundColor: '#B8E2F2' }]}>
                <Text style={{ fontWeight: '700', color: '#1B6B93', fontSize: 16 }}>
                  {reporte.avatar}
                </Text>
              </View>
            )}
            <View style={{ marginLeft: spacing.sm, flex: 1 }}>
              <Text style={typography.label}>{reporte.author}</Text>
              <Text style={typography.caption}>
                {reporte.username} · {tiempoDe(reporte)}
              </Text>
            </View>
          </Pressable>
          {reporte.categoria ? (
            <View style={[common.badge, { backgroundColor: colors.primaryLight }]}>
              <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>
                {capitalizar(reporte.categoria)}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Texto del reporte */}
        <TextoReporte texto={reporte.text} detalle style={{ marginTop: spacing.md }} />

        {/* Imagen con la ubicación encima; sin imagen, la ubicación va en una línea */}
        {reporte.image ? (
          <View style={styles.imageBox}>
            <Image
              source={{ uri: reporte.image }}
              style={[styles.image, { height: Math.min(width, height) * 0.6 }]}
            />
            {reporte.location ? (
              <View style={styles.locationPill}>
                <Ionicons name="location" size={13} color="#FFF" style={{ marginRight: 4 }} />
                <Text style={styles.locationText}>{reporte.location}</Text>
              </View>
            ) : null}
          </View>
        ) : reporte.location ? (
          <View style={[common.row, styles.locationLine]}>
            <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
            <Text style={typography.bodySmall}>{reporte.location}</Text>
          </View>
        ) : null}

        {/* Solo los reportes publicados con "Usar mi ubicación" traen coordenadas */}
        {tieneCoordenadas ? (
          <Pressable
            style={[common.row, styles.verMapa]}
            onPress={abrirMapa}
            hitSlop={6}
            accessibilityRole="link"
          >
            <Ionicons name="map-outline" size={16} color={colors.primary} />
            <Text style={typography.link}>Ver en mapa</Text>
          </Pressable>
        ) : null}

        <AccionesReporte reporte={reporte} onComentar={() => inputRef.current?.focus()} grande />

        {/* Comentarios */}
        <View style={styles.divider} />
        <Text style={[typography.sectionHeader, { marginBottom: spacing.sm }]}>Comentarios</Text>

        {estadoComentarios === 'cargando' ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.md }} />
        ) : estadoComentarios === 'error' ? (
          <View style={styles.avisoComentarios}>
            <Text style={typography.bodySmall}>No se pudieron cargar los comentarios.</Text>
            <Pressable onPress={cargarComentarios} hitSlop={8}>
              <Text style={typography.link}>Reintentar</Text>
            </Pressable>
          </View>
        ) : lista.length === 0 ? (
          <Text style={[typography.bodySmall, styles.avisoComentarios]}>
            Aún no hay comentarios. Sé el primero en responder.
          </Text>
        ) : (
          lista.map((c) => (
            <View key={c.id} style={styles.comentario}>
              <Pressable
                onPress={() => abrirAutorDe(c)}
                accessibilityRole="button"
                accessibilityLabel={`Perfil de ${c.autorNombre}`}
              >
                <View style={[common.avatarSm, { backgroundColor: colors.secondary }]}>
                  <Text style={styles.inicialesComentario}>{iniciales(c.autorNombre)}</Text>
                </View>
              </Pressable>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <Text
                  style={typography.caption}
                  onPress={() => abrirAutorDe(c)}
                >
                  <Text style={typography.label}>{c.autorNombre}</Text> {c.autorHandle} ·{' '}
                  {tiempoRelativo(c.creadoEn)}
                </Text>
                <Text style={[typography.body, { marginTop: spacing.xxs }]}>{c.texto}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Caja de comentario: sube con el teclado */}
      <View style={[styles.caja, { paddingBottom: spacing.sm + margenInferior }]}>
        <TextInput
          ref={inputRef}
          style={styles.input}
          value={texto}
          onChangeText={setTexto}
          placeholder="Publica tu respuesta"
          placeholderTextColor={colors.textTertiary}
          maxLength={MAX_COMENTARIO}
          multiline
        />
        <View style={styles.cajaLateral}>
          <Text style={typography.caption}>
            {texto.length}/{MAX_COMENTARIO}
          </Text>
          <Pressable
            style={[styles.responder, !puedeComentar && styles.responderDeshabilitado]}
            onPress={comentar}
            disabled={!puedeComentar}
            accessibilityRole="button"
          >
            <Text style={styles.responderTexto}>Responder</Text>
          </Pressable>
        </View>
      </View>

      <MenuOpciones
        visible={menuVisible}
        onClose={() => setMenuVisible(false)}
        opciones={opcionesMenu}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.bgCard,
  },
  container: {
    padding: spacing.md,
    backgroundColor: colors.bgCard,
  },
  imageBox: {
    marginTop: spacing.md,
    borderRadius: radius.md,
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
    borderRadius: radius.md,
  },
  locationPill: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.sm,
  },
  locationText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  verMapa: {
    marginTop: spacing.sm,
    gap: spacing.xs,
    alignSelf: 'flex-start',
  },
  locationLine: {
    marginTop: spacing.md,
    gap: 4,
  },
  avatarImg: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.md,
  },
  avisoComentarios: {
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  comentario: {
    flexDirection: 'row',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderLight,
  },
  inicialesComentario: {
    color: colors.textInverse,
    fontWeight: '700',
    fontSize: 12,
  },
  caja: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.bgCard,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  input: {
    ...common.searchBar,
    flex: 1,
    maxHeight: 100,
  },
  cajaLateral: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  responder: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
  },
  responderDeshabilitado: {
    opacity: 0.4,
  },
  responderTexto: {
    color: colors.textInverse,
    fontSize: 13,
    fontWeight: '700',
  },
});
