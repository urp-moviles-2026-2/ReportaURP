import { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { colors, typography, spacing, radius, common } from '../theme';
import { nombreSchema } from '../schemas/authSchema';
import { actualizarNombre, mensajeDeAuth } from '../services/auth';

// Editar perfil: por ahora solo el nombre visible (displayName de Firebase Auth)
export default function EditarNombreModal({ visible, nombreActual, onClose }) {
  const [nombre, setNombre] = useState(nombreActual ?? '');
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (visible) {
      setNombre(nombreActual ?? '');
      setError(null);
    }
  }, [visible, nombreActual]);

  const guardar = async () => {
    const resultado = nombreSchema.safeParse(nombre);
    if (!resultado.success) {
      setError(resultado.error.issues[0].message);
      return;
    }
    setGuardando(true);
    try {
      await actualizarNombre(resultado.data);
      onClose();
    } catch (e) {
      console.log('Error al actualizar el nombre:', e?.code ?? e);
      setError(mensajeDeAuth(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.fondo} behavior="padding">
        <View style={styles.tarjeta}>
          <Text style={typography.h3}>Editar perfil</Text>
          <Text style={[typography.label, { marginTop: spacing.md }]}>Nombre</Text>
          <TextInput
            style={[common.input, styles.input, error && styles.inputError]}
            value={nombre}
            onChangeText={setNombre}
            placeholder="Tu nombre"
            placeholderTextColor={colors.textTertiary}
            maxLength={40}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={guardar}
          />
          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}
          <Text style={[typography.caption, { marginTop: spacing.sm }]}>
            Tus reportes y comentarios anteriores conservan el nombre con el que se publicaron.
          </Text>

          <View style={styles.botones}>
            <Pressable style={[common.btnOutline, styles.boton]} onPress={onClose}>
              <Text style={common.btnOutlineText}>Cancelar</Text>
            </Pressable>
            <Pressable
              style={[common.btnPrimary, styles.boton]}
              onPress={guardar}
              disabled={guardando}
            >
              {guardando ? (
                <ActivityIndicator color={colors.textInverse} />
              ) : (
                <Text style={common.btnPrimaryText}>Guardar</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.bgOverlay,
  },
  tarjeta: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  input: {
    marginTop: spacing.xs,
  },
  inputError: {
    borderWidth: 1,
    borderColor: colors.danger,
  },
  error: {
    ...typography.bodySmall,
    color: colors.danger,
    marginTop: spacing.xs,
  },
  botones: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  boton: {
    flex: 1,
  },
});
