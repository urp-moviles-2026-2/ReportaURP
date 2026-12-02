import { useMemo, useState } from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, StackActions } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { colors, spacing, common } from '../theme';
import { selectReportes } from '../store/reportesSlice';
import { usePestanasPerfil, PESTANAS } from '../hooks/usePestanasPerfil';
import CabeceraPerfil, { BotonBanner } from '../components/perfil/CabeceraPerfil';
import PestanasPerfil from '../components/perfil/PestanasPerfil';
import EstadoPestana from '../components/perfil/EstadoPestana';
import TarjetaReporte from '../components/perfil/TarjetaReporte';

// Likes y Guardados son privados: el perfil de otra cuenta solo muestra estas dos
const PESTANAS_PUBLICAS = [PESTANAS.reportes, PESTANAS.reposts];

// Perfil de otro autor. Llega con { uid, nombre, handle, avatar, ejemplo } desde el
// feed, el Detalle o un comentario. Los autores de ejemplo no existen en Firestore:
// se muestran sus reportes locales y no se consulta nada
export default function PerfilUsuarioScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { uid, nombre = 'Usuario URP', handle, avatar, ejemplo = false } = useRoute().params ?? {};
  const [activa, setActiva] = useState('reportes');
  const remoto = usePestanasPerfil(ejemplo ? null : uid, activa);

  const feed = useSelector(selectReportes);
  const reportesDeEjemplo = useMemo(
    () => feed.filter((r) => r.ejemplo && r.username === handle),
    [feed, handle]
  );

  const estado = ejemplo ? 'listo' : remoto.estado;
  const lista = ejemplo ? reportesDeEjemplo : remoto.lista;

  // Se apila sobre este perfil, así al volver del Detalle se regresa aquí
  const abrirDetalle = (id, enfocarComentario) =>
    navigation.dispatch(StackActions.push('Reporte', { id, enfocarComentario }));

  const cabecera = (
    <View>
      <CabeceraPerfil
        nombre={nombre}
        handle={handle}
        avatar={avatar}
        izquierda={
          <BotonBanner icono="arrow-back" etiqueta="Volver" onPress={() => navigation.goBack()} />
        }
      />
      <PestanasPerfil
        pestanas={ejemplo ? [PESTANAS.reportes] : PESTANAS_PUBLICAS}
        activa={activa}
        onCambiar={setActiva}
      />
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
            mensajeVacio={PESTANAS[activa].vacio(false, nombre)}
            onReintentar={remoto.recargar}
          />
        }
        contentContainerStyle={{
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
  separador: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.borderLight,
  },
});
