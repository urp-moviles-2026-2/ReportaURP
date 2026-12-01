import { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHeaderHeight } from '@react-navigation/elements';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, typography, spacing, radius, common } from '../theme';
import { preguntar } from '../services/asistente';

const MAX_CARACTERES = 500;
const MENSAJE_ERROR = 'No pude responder en este momento. Inténtalo de nuevo.';

const SUGERENCIAS = [
  '¿Qué puedo hacer en esta app?',
  '¿Cómo publico un reporte?',
  '¿Dónde veo mis reportes?',
];

// La bienvenida y los errores son solo de la pantalla: nunca viajan al modelo
const BIENVENIDA = {
  id: 'bienvenida',
  rol: 'asistente',
  texto:
    'Hola, soy el asistente de Reporta URP. Puedo contarte qué hace la app y cómo usarla para reportar incidencias del campus.',
  local: true,
};

let contador = 0;
const nuevoId = () => `m${Date.now()}-${contador++}`;

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const listaRef = useRef(null);
  const [mensajes, setMensajes] = useState([BIENVENIDA]);
  const [texto, setTexto] = useState('');
  const [respondiendo, setRespondiendo] = useState(false);

  const yaPregunto = mensajes.some((m) => m.rol === 'usuario');
  const puedeEnviar = texto.trim().length > 0 && !respondiendo;

  const enviar = async (contenido) => {
    const limpio = contenido.trim();
    if (!limpio || respondiendo) return;

    const mensajeUsuario = { id: nuevoId(), rol: 'usuario', texto: limpio };
    const conversacion = [...mensajes, mensajeUsuario];
    setMensajes(conversacion);
    setTexto('');
    setRespondiendo(true);

    try {
      const historial = conversacion
        .filter((m) => !m.local)
        .map(({ rol, texto: t }) => ({ rol, texto: t }));
      const respuesta = await preguntar(historial);
      setMensajes((previos) => [...previos, { id: nuevoId(), rol: 'asistente', texto: respuesta }]);
    } catch {
      setMensajes((previos) => [
        ...previos,
        { id: nuevoId(), rol: 'asistente', texto: MENSAJE_ERROR, local: true, error: true },
      ]);
    } finally {
      setRespondiendo(false);
    }
  };

  const renderMensaje = ({ item }) => {
    const esUsuario = item.rol === 'usuario';
    return (
      <View
        style={[
          styles.burbuja,
          esUsuario ? styles.burbujaUsuario : styles.burbujaAsistente,
          item.error && styles.burbujaError,
        ]}
      >
        <Text
          style={[
            typography.body,
            esUsuario && styles.textoUsuario,
            item.error && styles.textoError,
          ]}
        >
          {item.texto}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={common.screen}
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
    >
      {/* Etiqueta y aviso de privacidad */}
      <View style={styles.aviso}>
        <View style={[common.row, { gap: spacing.xs }]}>
          <Ionicons name="sparkles" size={14} color={colors.primary} />
          <Text style={styles.etiqueta}>Asistente IA</Text>
        </View>
        <Text style={typography.caption}>
          Tus preguntas se envían a un modelo de IA. No compartas datos personales.
        </Text>
      </View>

      <FlatList
        ref={listaRef}
        data={mensajes}
        keyExtractor={(item) => item.id}
        renderItem={renderMensaje}
        contentContainerStyle={styles.lista}
        onContentSizeChange={() => listaRef.current?.scrollToEnd({ animated: true })}
        keyboardShouldPersistTaps="handled"
        ListFooterComponent={
          <>
            {!yaPregunto ? (
              <View style={styles.sugerencias}>
                {SUGERENCIAS.map((s) => (
                  <Pressable
                    key={s}
                    style={styles.chip}
                    onPress={() => enviar(s)}
                    disabled={respondiendo}
                    accessibilityRole="button"
                  >
                    <Text style={styles.chipTexto}>{s}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            {respondiendo ? <Text style={styles.escribiendo}>Escribiendo...</Text> : null}
          </>
        }
      />

      {/* Barra de escritura */}
      <View style={[styles.barra, { paddingBottom: spacing.sm + insets.bottom }]}>
        <TextInput
          style={styles.input}
          value={texto}
          onChangeText={setTexto}
          placeholder="Escribe tu pregunta"
          placeholderTextColor={colors.textTertiary}
          maxLength={MAX_CARACTERES}
          multiline
        />
        <Pressable
          style={[styles.enviar, !puedeEnviar && styles.enviarDeshabilitado]}
          onPress={() => enviar(texto)}
          disabled={!puedeEnviar}
          accessibilityRole="button"
          accessibilityLabel="Enviar"
          hitSlop={6}
        >
          <Ionicons name="send" size={18} color={colors.textInverse} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  aviso: {
    backgroundColor: colors.bgCard,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.xxs,
  },
  etiqueta: {
    ...typography.label,
    color: colors.primary,
  },
  lista: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  burbuja: {
    maxWidth: '85%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
  },
  burbujaUsuario: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
    borderBottomRightRadius: radius.xs,
  },
  burbujaAsistente: {
    alignSelf: 'flex-start',
    backgroundColor: colors.bgCard,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderBottomLeftRadius: radius.xs,
  },
  burbujaError: {
    borderColor: colors.danger,
  },
  textoUsuario: {
    color: colors.textInverse,
  },
  textoError: {
    color: colors.danger,
  },
  sugerencias: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  chipTexto: {
    ...typography.label,
    color: colors.primaryDark,
  },
  escribiendo: {
    ...typography.caption,
    fontStyle: 'italic',
    marginTop: spacing.sm,
  },
  barra: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    backgroundColor: colors.bgCard,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  input: {
    ...common.searchBar,
    flex: 1,
    maxHeight: 120,
  },
  enviar: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  enviarDeshabilitado: {
    opacity: 0.4,
  },
});
