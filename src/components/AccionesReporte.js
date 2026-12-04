import { View, Text, Pressable, Animated, StyleSheet } from 'react-native';
import { useSelector } from 'react-redux';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, typography, spacing } from '../theme';
import { useSesion } from '../context/SesionContext';
import { interaccionesDe, selectEstaGuardado } from '../store/reportesSlice';
import { useAccionesReporte } from '../hooks/useAccionesReporte';
import { useAnimacionIcono } from '../hooks/useAnimacionIcono';

// Fila de acciones de un reporte, la misma en el feed, el Detalle y el Perfil:
// comentar, repost, like, guardar y compartir. Repost, like y guardar animan su icono
// solo cuando el usuario los activa (ver useAnimacionIcono)
export default function AccionesReporte({ reporte, onComentar, grande = false }) {
  const { usuario } = useSesion();
  const { like, repost, guardar, compartir } = useAccionesReporte();
  const guardado = useSelector(selectEstaGuardado(reporte.id));
  const { conLike, likes, reposteado, reposts } = interaccionesDe(reporte, usuario?.id);
  const tamano = grande ? 22 : 18;

  return (
    <View style={styles.fila}>
      <Boton
        icono="chatbubble-outline"
        tamano={tamano}
        contador={reporte.comments}
        onPress={onComentar}
        etiqueta="Comentar"
      />
      <Boton
        icono="repeat-outline"
        tamano={tamano + 1}
        contador={reposts}
        color={reposteado ? colors.primary : colors.textSecondary}
        animacion="giro"
        activo={reposteado}
        onPress={() => repost(reporte)}
        etiqueta={reposteado ? 'Quitar repost' : 'Repostear'}
      />
      <Boton
        icono={conLike ? 'heart' : 'heart-outline'}
        tamano={tamano + 1}
        contador={likes}
        color={conLike ? colors.danger : colors.textSecondary}
        animacion="rebote"
        activo={conLike}
        onPress={() => like(reporte)}
        etiqueta={conLike ? 'Quitar me gusta' : 'Me gusta'}
      />
      <Boton
        icono={guardado ? 'bookmark' : 'bookmark-outline'}
        tamano={tamano}
        color={guardado ? colors.primary : colors.textSecondary}
        animacion="salto"
        activo={guardado}
        onPress={() => guardar(reporte, guardado)}
        etiqueta={guardado ? 'Quitar de guardados' : 'Guardar'}
      />
      <Boton
        icono="share-outline"
        tamano={tamano}
        onPress={() => compartir(reporte)}
        etiqueta="Compartir"
      />
    </View>
  );
}

// animacion: tipo de useAnimacionIcono; activo: estado antes de pulsar. Solo se anima
// el icono (nunca el contador) y solo al pasar de inactivo a activo
function Boton({
  icono,
  tamano,
  contador,
  color = colors.textSecondary,
  onPress,
  etiqueta,
  animacion = null,
  activo = false,
}) {
  const { estilo, disparar } = useAnimacionIcono(animacion, activo);

  const pulsar = () => {
    if (animacion && !activo) disparar();
    onPress?.();
  };

  return (
    <Pressable
      style={styles.boton}
      hitSlop={8}
      onPress={pulsar}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
    >
      {estilo ? (
        <Animated.View style={estilo}>
          <Ionicons name={icono} size={tamano} color={color} />
        </Animated.View>
      ) : (
        <Ionicons name={icono} size={tamano} color={color} />
      )}
      {contador !== undefined ? (
        <Text style={[typography.caption, styles.contador, { color }]}>{contador}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contador: {
    marginLeft: 6,
  },
});
