import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { colors, typography, spacing, radius, common } from '../../theme';
import { tiempoDe } from '../../utils/fecha';
import { useAbrirPerfil, autorDeReporte } from '../../hooks/useAbrirPerfil';
import AccionesReporte from '../AccionesReporte';
import TextoReporte from '../TextoReporte';

// Reporte en las listas de los perfiles: autor (abre su perfil), texto y acciones.
// onAbrir(id, enfocarComentario): cada perfil decide a qué Detalle navegar
export default function TarjetaReporte({ reporte, onAbrir }) {
  const abrirPerfil = useAbrirPerfil();
  const avatarEsUrl = typeof reporte.avatar === 'string' && reporte.avatar.startsWith('http');
  const abrirDetalle = (enfocarComentario = false) => onAbrir(reporte.id, enfocarComentario);

  return (
    <Pressable style={styles.tarjeta} onPress={() => abrirDetalle()}>
      <Pressable
        style={common.row}
        onPress={() => abrirPerfil(autorDeReporte(reporte))}
        accessibilityRole="button"
        accessibilityLabel={`Perfil de ${reporte.author}`}
      >
        {avatarEsUrl ? (
          <Image source={{ uri: reporte.avatar }} style={styles.avatarImg} />
        ) : (
          <View style={[common.avatarSm, { backgroundColor: colors.secondary }]}>
            <Text style={styles.avatarTexto}>{reporte.avatar}</Text>
          </View>
        )}
        <Text style={[typography.caption, styles.autor]} numberOfLines={1}>
          <Text style={typography.label}>{reporte.author}</Text> {reporte.username} ·{' '}
          {tiempoDe(reporte)}
        </Text>
      </Pressable>

      <TextoReporte texto={reporte.text} style={{ marginTop: spacing.sm }} />

      <AccionesReporte reporte={reporte} onComentar={() => abrirDetalle(true)} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    backgroundColor: colors.bgCard,
    padding: spacing.md,
  },
  avatarImg: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
  },
  avatarTexto: {
    fontWeight: '700',
    color: colors.textInverse,
    fontSize: 12,
  },
  autor: {
    flex: 1,
    marginLeft: spacing.sm,
  },
});
