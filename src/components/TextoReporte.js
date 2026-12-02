import { View, Text, StyleSheet } from 'react-native';
import { typography, spacing } from '../theme';

// El texto de un reporte se guarda como "título\ndescripción" (textoDeReporte).
// En listas la descripción se corta a 3 líneas; en el Detalle se ve completa y el
// título es más grande
export default function TextoReporte({ texto = '', detalle = false, style }) {
  const [titulo, ...resto] = texto.split('\n');
  const descripcion = resto.join('\n').trim();

  return (
    <View style={style}>
      <Text style={detalle ? typography.tituloDetalle : typography.tituloReporte}>{titulo}</Text>
      {descripcion ? (
        <Text
          style={[typography.descripcionReporte, styles.descripcion]}
          numberOfLines={detalle ? undefined : 3}
        >
          {descripcion}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  descripcion: {
    marginTop: spacing.xs,
  },
});
