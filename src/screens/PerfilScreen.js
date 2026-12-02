import { useState } from 'react';
import { View, FlatList, Pressable, Text, Alert, Share, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, spacing, radius, common } from '../theme';
import { useSesion } from '../context/SesionContext';
import { useCerrarSesion } from '../hooks/useCerrarSesion';
import { usePestanasPerfil, PESTANAS } from '../hooks/usePestanasPerfil';
import { handleDe } from '../utils/usuario';
import CabeceraPerfil, { BotonBanner } from '../components/perfil/CabeceraPerfil';
import PestanasPerfil from '../components/perfil/PestanasPerfil';
import EstadoPestana from '../components/perfil/EstadoPestana';
import TarjetaReporte from '../components/perfil/TarjetaReporte';
import MenuOpciones from '../components/MenuOpciones';
import EditarNombreModal from '../components/EditarNombreModal';

const PESTANAS_PROPIAS = [PESTANAS.reportes, PESTANAS.reposts, PESTANAS.likes, PESTANAS.guardados];

export default function PerfilScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { usuario } = useSesion();
  const cerrarSesion = useCerrarSesion();
  const [activa, setActiva] = useState('reportes');
  const { estado, lista, recargar } = usePestanasPerfil(usuario?.id, activa);
  const [menuVisible, setMenuVisible] = useState(false);
  const [editando, setEditando] = useState(false);
  const handle = handleDe(usuario?.correo);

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
      message: `Sigue los reportes de ${usuario?.nombre} (${handle}) en Reporta URP, la app para reportar incidencias del campus.`,
    }).catch((error) => console.log('Error al compartir:', error?.message ?? error));

  // DetalleReporte vive dentro de InicioTab
  const abrirDetalle = (id, enfocarComentario) =>
    navigation.navigate('InicioTab', {
      screen: 'DetalleReporte',
      params: { id, enfocarComentario },
    });

  // usuario es null un instante al cerrar sesión
  const cabecera = (
    <View>
      <CabeceraPerfil
        nombre={usuario?.nombre}
        handle={handle}
        derecha={
          <>
            <BotonBanner
              icono="sparkles-outline"
              etiqueta="Asistente IA"
              onPress={() => navigation.navigate('Chat')}
            />
            <BotonBanner
              icono="ellipsis-horizontal"
              etiqueta="Más opciones"
              onPress={() => setMenuVisible(true)}
            />
          </>
        }
        botones={
          <>
            <Pressable style={styles.botonTexto} onPress={() => setEditando(true)}>
              <Text style={styles.botonTextoLabel}>Editar perfil</Text>
            </Pressable>
            <Pressable
              style={styles.botonIcono}
              onPress={compartirPerfil}
              accessibilityRole="button"
              accessibilityLabel="Compartir perfil"
            >
              <Ionicons name="share-outline" size={18} color={colors.textPrimary} />
            </Pressable>
          </>
        }
      />
      <PestanasPerfil pestanas={PESTANAS_PROPIAS} activa={activa} onCambiar={setActiva} />
    </View>
  );

  return (
    <View style={common.screen}>
      <FlatList
        data={estado === 'listo' ? lista : []}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={cabecera}
        renderItem={({ item }) => <TarjetaReporte reporte={item} onAbrir={abrirDetalle} />}
        ListEmptyComponent={
          <EstadoPestana
            estado={estado}
            icono={PESTANAS[activa].icono}
            mensajeVacio={PESTANAS[activa].vacio(true)}
            onReintentar={recargar}
          />
        }
        contentContainerStyle={[
          styles.listContent,
          { paddingLeft: insets.left, paddingRight: insets.right },
        ]}
        ItemSeparatorComponent={() => <View style={styles.separador} />}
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
  listContent: {
    paddingBottom: spacing.xxl * 2,
  },
  botonTexto: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgCard,
  },
  botonTextoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  botonIcono: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  separador: {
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
