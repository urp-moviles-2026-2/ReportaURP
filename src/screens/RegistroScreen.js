import { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { colors, typography, spacing, radius, common } from '../theme';
import { useSesion } from '../context/SesionContext';
import { mensajeDeAuth } from '../services/auth';
import { registroSchema, registroVacio } from '../schemas/authSchema';
import FormField from '../components/FormField';

export default function RegistroScreen() {
  const navigation = useNavigation();
  const { registrar } = useSesion();
  const correoRef = useRef(null);
  const claveRef = useRef(null);
  const confirmarRef = useRef(null);

  const {
    control,
    handleSubmit,
    setError,
    watch,
    trigger,
    getFieldState,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registroSchema),
    defaultValues: registroVacio,
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });

  // Si cambia la clave después de confirmarla, se vuelve a revisar si coinciden
  const clave = watch('clave');
  useEffect(() => {
    if (getFieldState('confirmarClave').isTouched) trigger('confirmarClave');
  }, [clave, getFieldState, trigger]);

  // Al crear la cuenta Firebase deja la sesión abierta y el listener cambia las pantallas
  const onSubmit = async ({ nombre, correo, clave: nuevaClave }) => {
    try {
      await registrar({ nombre, correo, clave: nuevaClave });
    } catch (error) {
      setError('root', { message: mensajeDeAuth(error) });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Crea tu cuenta.</Text>
          <Text style={[typography.bodySmall, { marginBottom: spacing.lg }]}>
            Con tu cuenta puedes publicar reportes y ver los tuyos en tu perfil.
          </Text>

          <FormField
            control={control}
            name="nombre"
            label="Nombre"
            placeholder="Tu nombre y apellido"
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            onSubmitEditing={() => correoRef.current?.focus()}
          />

          <FormField
            ref={correoRef}
            control={control}
            name="correo"
            label="Correo"
            placeholder="tucorreo@urp.edu.pe"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => claveRef.current?.focus()}
          />

          <FormField
            ref={claveRef}
            control={control}
            name="clave"
            label="Contraseña"
            placeholder="Mínimo 8 caracteres"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
            onSubmitEditing={() => confirmarRef.current?.focus()}
          />

          <FormField
            ref={confirmarRef}
            control={control}
            name="confirmarClave"
            label="Confirmar contraseña"
            placeholder="Repite tu contraseña"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={handleSubmit(onSubmit)}
          />

          {errors.root ? (
            <Text style={styles.rootError} accessibilityRole="alert">
              {errors.root.message}
            </Text>
          ) : null}

          <Pressable
            style={[common.btnPrimary, styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
            onPress={handleSubmit(onSubmit)}
            disabled={isSubmitting}
          >
            <Text style={common.btnPrimaryText}>
              {isSubmitting ? 'Creando cuenta...' : 'Registrarme'}
            </Text>
          </Pressable>

          <View style={styles.linkRow}>
            <Text style={typography.bodySmall}>¿Ya tienes cuenta? </Text>
            <Pressable onPress={() => navigation.navigate('Login')} hitSlop={8}>
              <Text style={typography.link}>Inicia sesión</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgCard,
  },
  flex: {
    flex: 1,
  },
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },
  title: {
    ...typography.h1,
    fontSize: 32,
    marginBottom: spacing.sm,
  },
  rootError: {
    ...typography.bodySmall,
    color: colors.danger,
    marginBottom: spacing.md,
  },
  submitBtn: {
    marginTop: spacing.sm,
    paddingVertical: 14,
    borderRadius: radius.md,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
});
