import { useRef } from 'react';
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
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, typography, spacing, radius, common } from '../theme';
import { useSesion } from '../context/SesionContext';
import { mensajeDeAuth } from '../services/auth';
import { loginSchema, loginVacio } from '../schemas/authSchema';
import FormField from '../components/FormField';

export default function LoginScreen() {
  const navigation = useNavigation();
  const { iniciarSesion } = useSesion();
  const claveRef = useRef(null);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: loginVacio,
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });

  // No se navega: si sale bien, el listener de sesión cambia las pantallas
  const onSubmit = async ({ correo, clave }) => {
    try {
      await iniciarSesion(correo, clave);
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
          {/* Tarjeta ilustrativa superior (estilo mockup) */}
          <View style={styles.topCardContainer}>
            <View style={styles.miniCard}>
              <View style={common.row}>
                <View style={[common.avatarSm, styles.miniAvatar]}>
                  <Text style={styles.miniAvatarText}>URP</Text>
                </View>
                <View style={{ marginLeft: spacing.sm, flex: 1 }}>
                  <View style={styles.skeletonLineShort} />
                </View>
              </View>
              <View style={[styles.skeletonLine, { marginTop: spacing.sm }]} />
              <View style={[common.row, { marginTop: spacing.sm, gap: spacing.md - 4 }]}>
                <Ionicons name="heart" size={14} color={colors.danger} />
                <Ionicons name="chatbubble-outline" size={13} color={colors.textTertiary} />
                <Ionicons name="share-outline" size={13} color={colors.textTertiary} />
              </View>
            </View>
          </View>

          <Text style={styles.title}>Bienvenido.</Text>

          <FormField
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
            placeholder="Tu contraseña"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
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
              {isSubmitting ? 'Ingresando...' : 'Entrar a Reporta URP'}
            </Text>
          </Pressable>

          <View style={styles.linkRow}>
            <Text style={typography.bodySmall}>¿No tienes cuenta? </Text>
            <Pressable onPress={() => navigation.navigate('Registro')} hitSlop={8}>
              <Text style={typography.link}>Crea una</Text>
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
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  topCardContainer: {
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  miniCard: {
    width: '80%',
    backgroundColor: colors.bgCard,
    borderRadius: radius.md,
    padding: spacing.md,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  miniAvatar: {
    width: 28,
    height: 28,
  },
  miniAvatarText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textInverse,
  },
  skeletonLineShort: {
    height: 8,
    width: '50%',
    backgroundColor: colors.border,
    borderRadius: radius.xs,
  },
  skeletonLine: {
    height: 10,
    width: '90%',
    backgroundColor: colors.border,
    borderRadius: radius.xs,
  },
  title: {
    ...typography.h1,
    fontSize: 32,
    marginBottom: spacing.lg,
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
