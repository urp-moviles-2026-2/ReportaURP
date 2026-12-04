import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, StackActions } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, typography, spacing, radius, common } from '../theme';
import { getFeedReportes } from '../services/reportes';
import { reportesRecibidos, selectMapaReportes } from '../store/reportesSlice';
import { CATEGORIAS } from '../schemas/reporteSchema';
import { filtrarReportes, autoresDe, filtrarPersonas } from '../utils/busqueda';
import { useAbrirPerfil } from '../hooks/useAbrirPerfil';
import TarjetaReporte from '../components/perfil/TarjetaReporte';

// Se buscan en el cliente los últimos reportes: sin colecciones, índices ni reglas nuevas
const LIMITE_BUSQUEDA = 100;
const ESPERA_MS = 250; // debounce del texto

const MODOS = [
  {
    clave: 'reportes',
    titulo: 'Reportes',
    icono: 'document-text-outline',
    placeholder: 'Buscar por título, texto o ubicación',
  },
  {
    clave: 'categorias',
    titulo: 'Categorías',
    icono: 'pricetags-outline',
    placeholder: 'Filtrar por texto dentro de la categoría',
  },
  {
    clave: 'personas',
    titulo: 'Personas',
    icono: 'people-outline',
    placeholder: 'Buscar por nombre o @usuario',
  },
];

const capitalizar = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export default function BuscarScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const abrirPerfil = useAbrirPerfil();
  const mapaReportes = useSelector(selectMapaReportes);

  const [estado, setEstado] = useState('cargando'); // 'cargando' | 'error' | 'listo'
  const [ids, setIds] = useState([]); // ids de los últimos reportes, en orden
  const [refrescando, setRefrescando] = useState(false);
  const yaCargoRef = useRef(false);

  const [modo, setModo] = useState('reportes');
  const [categoria, setCategoria] = useState(''); // '' = todas
  const [texto, setTexto] = useState('');
  const [consulta, setConsulta] = useState(''); // texto tras el debounce

  // Los reportes van al store (reportesRecibidos) para que like, repost, guardar y el
  // Detalle funcionen igual que en el feed; aquí solo se guardan los ids. Con then y no
  // async/await: el estado cambia en los callbacks de la promesa, no dentro del effect
  const cargar = useCallback(
    () =>
      getFeedReportes(LIMITE_BUSQUEDA).then(
        (reportes) => {
          dispatch(reportesRecibidos(reportes));
          setIds(reportes.map((r) => String(r.id)));
          yaCargoRef.current = true;
          setEstado('listo');
        },
        (error) => {
          console.log('Error al cargar la búsqueda:', error?.code ?? error);
          if (yaCargoRef.current) {
            Alert.alert('No se pudo actualizar', 'Revisa tu conexión e inténtalo de nuevo.');
          } else {
            setEstado('error');
          }
        }
      ),
    [dispatch]
  );

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    const espera = setTimeout(() => setConsulta(texto), ESPERA_MS);
    return () => clearTimeout(espera);
  }, [texto]);

  const reintentar = () => {
    setEstado('cargando');
    cargar();
  };

  const refrescar = async () => {
    setRefrescando(true);
    await cargar();
    setRefrescando(false);
  };

  // Un reporte borrado sale del store y, con el filter, también de aquí
  const reportes = useMemo(
    () => ids.map((id) => mapaReportes.get(id)).filter(Boolean),
    [ids, mapaReportes]
  );

  const resultados = useMemo(() => {
    if (modo === 'personas') return filtrarPersonas(autoresDe(reportes), consulta);
    return filtrarReportes(reportes, consulta, modo === 'categorias' ? categoria : '');
  }, [modo, reportes, consulta, categoria]);

  // El Detalle se apila en el RootStack (ruta Reporte) para volver a la búsqueda
  const abrirDetalle = (id, enfocarComentario) =>
    navigation.dispatch(StackActions.push('Reporte', { id, enfocarComentario }));

  const modoActual = MODOS.find((m) => m.clave === modo);
  const esPersonas = modo === 'personas';

  const contador = esPersonas
    ? plural(resultados.length, 'persona encontrada', 'personas encontradas')
    : plural(resultados.length, 'reporte encontrado', 'reportes encontrados');

  const renderPersona = ({ item }) => (
    <Pressable
      style={styles.persona}
      onPress={() => abrirPerfil(item)}
      accessibilityRole="button"
      accessibilityLabel={`Perfil de ${item.nombre}`}
    >
      <View style={[common.avatarSm, styles.avatar]}>
        <Text style={styles.avatarTexto}>{item.avatar}</Text>
      </View>
      <View style={styles.personaTextos}>
        <Text style={typography.label} numberOfLines={1}>
          {item.nombre}
        </Text>
        <Text style={typography.caption} numberOfLines={1}>
          {item.handle} · {plural(item.reportes, 'reporte', 'reportes')}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
    </Pressable>
  );

  return (
    <SafeAreaView style={common.screen} edges={['top', 'left', 'right']}>
      <View style={styles.cabecera}>
        <Text style={[typography.h1, { marginBottom: spacing.xs }]}>Explorar</Text>
        <Text style={[typography.bodySmall, { marginBottom: spacing.md }]}>
          Encuentra reportes e incidencias del campus
        </Text>

        <View style={styles.searchRow}>
          <Ionicons
            name="search"
            size={18}
            color={colors.textTertiary}
            style={{ marginRight: spacing.sm }}
          />
          <TextInput
            style={styles.searchInput}
            value={texto}
            onChangeText={setTexto}
            placeholder={modoActual.placeholder}
            placeholderTextColor={colors.textTertiary}
            underlineColorAndroid="transparent"
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            accessibilityLabel="Buscar"
          />
          {texto ? (
            <Pressable
              onPress={() => setTexto('')}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Borrar búsqueda"
            >
              <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
            </Pressable>
          ) : null}
        </View>

        {/* Chips en filas que se envuelven, sin scroll horizontal: deslizar de lado
            cambia de pestaña principal */}
        <View style={styles.chips}>
          {MODOS.map((m) => (
            <Chip
              key={m.clave}
              etiqueta={m.titulo}
              icono={m.icono}
              activo={modo === m.clave}
              onPress={() => setModo(m.clave)}
            />
          ))}
        </View>

        {modo === 'categorias' ? (
          <View style={[styles.chips, styles.chipsCategorias]}>
            <Chip etiqueta="Todas" activo={categoria === ''} onPress={() => setCategoria('')} />
            {CATEGORIAS.map((c) => (
              <Chip
                key={c}
                etiqueta={capitalizar(c)}
                activo={categoria === c}
                onPress={() => setCategoria(c)}
              />
            ))}
          </View>
        ) : null}
      </View>

      {estado === 'cargando' ? (
        <View style={common.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : estado === 'error' ? (
        <View style={[common.centered, styles.mensaje]}>
          <Ionicons name="cloud-offline-outline" size={40} color={colors.textTertiary} />
          <Text style={[typography.body, styles.textoCentrado]}>
            No se pudieron cargar los reportes. Revisa tu conexión.
          </Text>
          <Pressable style={[common.btnPrimary, styles.reintentar]} onPress={reintentar}>
            <Text style={common.btnPrimaryText}>Reintentar</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          key={esPersonas ? 'personas' : 'reportes'}
          data={resultados}
          keyExtractor={(item) => (esPersonas ? item.uid : String(item.id))}
          renderItem={
            esPersonas
              ? renderPersona
              : ({ item }) => <TarjetaReporte reporte={item} onAbrir={abrirDetalle} />
          }
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={refrescar}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListHeaderComponent={
            <Text style={[typography.caption, styles.contador]} accessibilityLiveRegion="polite">
              {contador} · entre los últimos {plural(reportes.length, 'reporte', 'reportes')}
            </Text>
          }
          ListEmptyComponent={
            <SinResultados
              modo={modo}
              consulta={consulta.trim()}
              categoria={categoria}
              hayReportes={reportes.length > 0}
            />
          }
          contentContainerStyle={[
            styles.listContent,
            { paddingLeft: insets.left, paddingRight: insets.right },
          ]}
          ItemSeparatorComponent={() => <View style={styles.separador} />}
        />
      )}

      {/* Botón flotante '+' en la esquina inferior derecha */}
      <Pressable
        style={[styles.fab, { marginRight: insets.right }]}
        onPress={() => navigation.navigate('NuevoReporte')}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Nuevo reporte"
      >
        <Ionicons name="add" size={26} color="#FFFFFF" />
      </Pressable>
    </SafeAreaView>
  );
}

function Chip({ etiqueta, icono, activo, onPress }) {
  const color = activo ? colors.primaryDark : colors.textSecondary;
  return (
    <Pressable
      style={[styles.chip, activo && styles.chipActivo]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: activo }}
    >
      {icono ? <Ionicons name={icono} size={14} color={color} /> : null}
      <Text style={[styles.chipTexto, activo && styles.chipTextoActivo]}>{etiqueta}</Text>
    </Pressable>
  );
}

// Mensaje claro según lo que se buscó, para que se entienda por qué no hay nada
function SinResultados({ modo, consulta, categoria, hayReportes }) {
  let titulo;
  let ayuda = null;

  if (!hayReportes) {
    titulo = 'Aún no hay reportes publicados en el campus.';
  } else if (modo === 'personas') {
    titulo = consulta
      ? `Nadie con "${consulta}" entre quienes publicaron reportes.`
      : 'Aún no hay personas con reportes publicados.';
    ayuda = 'Solo aparecen las personas que ya publicaron al menos un reporte.';
  } else if (modo === 'categorias' && categoria) {
    const nombre = capitalizar(categoria);
    titulo = consulta
      ? `No hay reportes de ${nombre} que coincidan con "${consulta}".`
      : `No hay reportes de ${nombre} entre los últimos ${LIMITE_BUSQUEDA}.`;
    ayuda = 'Prueba con otra categoría o elige "Todas".';
  } else {
    titulo = `No hay reportes que coincidan con "${consulta}".`;
    ayuda = 'Prueba con otra palabra, el nombre de un pabellón o un aula.';
  }

  return (
    <View style={styles.mensaje}>
      <Ionicons
        name={modo === 'personas' ? 'people-outline' : 'search-outline'}
        size={36}
        color={colors.textTertiary}
      />
      <Text style={[typography.body, styles.textoCentrado]}>{titulo}</Text>
      {ayuda ? <Text style={[typography.caption, styles.textoCentrado]}>{ayuda}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cabecera: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: colors.bgScreen,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgInput,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    fontSize: 14,
    color: colors.textPrimary,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  chipsCategorias: {
    marginTop: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgCard,
  },
  chipActivo: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  chipTexto: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  chipTextoActivo: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  contador: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: spacing.xxl * 2,
  },
  separador: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderLight,
  },
  persona: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.bgCard,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  avatar: {
    backgroundColor: colors.secondary,
  },
  avatarTexto: {
    fontWeight: '700',
    color: colors.textInverse,
    fontSize: 12,
  },
  personaTextos: {
    flex: 1,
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
