import { View, Text, Image, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, typography, spacing, radius, common } from '../../theme';
import { iniciales } from '../../utils/usuario';

// Banner, avatar, nombre y @handle; la usan el perfil propio y el de otros usuarios.
// izquierda / derecha: botones sobre el banner. botones: lo que va junto al avatar
export default function CabeceraPerfil({ nombre, handle, avatar, izquierda, derecha, botones }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const avatarEsUrl = typeof avatar === 'string' && avatar.startsWith('http');

  return (
    <View>
      <View style={[styles.banner, { height: height * 0.15 + insets.top }]}>
        {izquierda ? (
          <View style={[styles.accionesBanner, { top: insets.top + spacing.sm, left: spacing.md }]}>
            {izquierda}
          </View>
        ) : null}
        {derecha ? (
          <View style={[styles.accionesBanner, { top: insets.top + spacing.sm, right: spacing.md }]}>
            {derecha}
          </View>
        ) : null}
      </View>

      <View style={styles.cuerpo}>
        <View style={[common.rowBetween, { alignItems: 'flex-start' }]}>
          {avatarEsUrl ? (
            <Image source={{ uri: avatar }} style={styles.avatar} />
          ) : (
            <View style={styles.avatar}>
              <Text style={styles.avatarTexto}>{iniciales(nombre)}</Text>
            </View>
          )}
          {botones ? <View style={styles.botones}>{botones}</View> : null}
        </View>

        <Text style={[typography.h2, { marginTop: spacing.sm }]}>{nombre}</Text>
        {handle ? <Text style={typography.caption}>{handle}</Text> : null}
      </View>
    </View>
  );
}

// Botón redondo semitransparente que va sobre el banner
export function BotonBanner({ icono, onPress, etiqueta }) {
  return (
    <Pressable
      style={styles.botonBanner}
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
    >
      <Ionicons name={icono} size={18} color={colors.textInverse} />
    </Pressable>
  );
}

const TAMANO_AVATAR = 76;

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.secondary,
  },
  accionesBanner: {
    position: 'absolute',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  botonBanner: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.bgOverlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cuerpo: {
    paddingHorizontal: spacing.md,
    marginTop: -TAMANO_AVATAR / 2,
    paddingBottom: spacing.md,
  },
  avatar: {
    width: TAMANO_AVATAR,
    height: TAMANO_AVATAR,
    borderRadius: TAMANO_AVATAR / 2,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.bgCard,
  },
  avatarTexto: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textInverse,
  },
  // Debajo del banner, a la altura de la mitad inferior del avatar
  botones: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: TAMANO_AVATAR / 2 + spacing.sm,
  },
});
