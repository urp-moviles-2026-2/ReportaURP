import { useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useForm } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import { zodResolver } from '@hookform/resolvers/zod';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, typography, spacing, radius, common } from '../theme';
import { reporteSchema, reporteVacio, CATEGORIAS } from '../schemas/reporteSchema';
import { agregarReporte, textoDeReporte } from '../store/reportesSlice';
import { crearReporte } from '../services/reportes';
import { useSesion } from '../context/SesionContext';
import { iniciales, handleDe } from '../utils/usuario';
import FormField from '../components/FormField';
import ChipSelectField from '../components/ChipSelectField';
import { useTecladoVisible } from '../hooks/useTecladoVisible';
import { useUbicacionActual } from '../hooks/useUbicacionActual';

export default function NuevoReporteScreen() {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const { usuario } = useSesion();
  const descripcionRef = useRef(null);
  const ubicacionRef = useRef(null);
  const insets = useSafeAreaInsets();
  const tecladoVisible = useTecladoVisible();
  const { buscando, obtener } = useUbicacionActual();
  // { texto, lat, lng } que puso el GPS en el campo Ubicación
  const [gps, setGps] = useState(null);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(reporteSchema),
    defaultValues: reporteVacio,
    mode: 'onBlur',
    reValidateMode: 'onChange',
  });

  const descripcion = watch('descripcion');
  // Si el usuario cambia a mano el texto que puso el GPS, las coordenadas ya no le
  // corresponden y se descartan
  const usaGps = Boolean(gps) && watch('ubicacion') === gps.texto;

  const usarMiUbicacion = async () => {
    const ubicacion = await obtener();
    if (!ubicacion) return;
    setGps(ubicacion);
    setValue('ubicacion', ubicacion.texto, { shouldValidate: true, shouldDirty: true });
  };

  // Primero se guarda en el servidor; solo si sale bien se agrega al feed.
  // Si falla, el formulario conserva lo escrito para reintentar
  const onSubmit = async (datos) => {
    try {
      const creado = await crearReporte(
        {
          texto: textoDeReporte(datos),
          ubicacion: datos.ubicacion,
          categoria: datos.categoria,
          lat: usaGps ? gps.lat : undefined,
          lng: usaGps ? gps.lng : undefined,
        },
        usuario
      );
      dispatch(
        agregarReporte({
          ...datos,
          id: creado.id,
          creadoEn: creado.creadoEn,
          lat: creado.lat,
          lng: creado.lng,
          autor: usuario,
        })
      );
      Alert.alert('Reporte enviado', 'Tu reporte se registró correctamente.');
      reset();
      navigation.goBack();
    } catch (error) {
      console.log('Error al publicar reporte:', error?.code ?? error);
      setError('root', {
        message: 'No se pudo publicar el reporte. Revisa tu conexión e inténtalo de nuevo.',
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* padding también en Android: con edge-to-edge la ventana no se encoge sola */}
      <KeyboardAvoidingView style={styles.container} behavior="padding">
        {/* Barra superior personalizada: Cancelar a la izquierda, Publicar a la derecha */}
        <View style={styles.topHeader}>
          <Pressable onPress={() => navigation.goBack()} hitSlop={10}>
            <Text style={styles.cancelText}>Cancelar</Text>
          </Pressable>

          <Pressable
            style={[
              styles.publishBtn,
              isSubmitting ? styles.publishBtnDisabled : styles.publishBtnActive,
            ]}
            onPress={handleSubmit(onSubmit)}
            disabled={isSubmitting}
          >
            <Text
              style={[
                styles.publishText,
                isSubmitting ? styles.publishTextDisabled : styles.publishTextActive,
              ]}
            >
              {isSubmitting ? 'Publicando...' : 'Publicar'}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.body}
          contentContainerStyle={styles.bodyContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[common.row, { marginBottom: spacing.md }]}>
            <View style={[common.avatarSm, { backgroundColor: '#F7B731' }]}>
              <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 13 }}>
                {iniciales(usuario?.nombre)}
              </Text>
            </View>
            <View style={{ marginLeft: spacing.sm }}>
              <Text style={typography.label}>{usuario?.nombre}</Text>
              <Text style={typography.caption}>{handleDe(usuario?.correo)}</Text>
            </View>
          </View>

          {errors.root ? (
            <Text style={styles.rootError} accessibilityRole="alert">
              {errors.root.message}
            </Text>
          ) : null}

          <FormField
            control={control}
            name="titulo"
            label="Título"
            placeholder="¿Qué quieres reportar?"
            maxLength={60}
            autoFocus
            returnKeyType="next"
            onSubmitEditing={() => descripcionRef.current?.focus()}
          />

          <FormField
            ref={descripcionRef}
            control={control}
            name="descripcion"
            label="Descripción"
            placeholder="Cuéntanos más detalles (opcional)"
            multiline
            maxLength={300}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => ubicacionRef.current?.focus()}
          />

          <FormField
            ref={ubicacionRef}
            control={control}
            name="ubicacion"
            label="Ubicación"
            placeholder="Ej. Pabellón B, segundo piso"
            returnKeyType="done"
          />

          <ChipSelectField control={control} name="categoria" label="Categoría" options={CATEGORIAS} />
        </ScrollView>

        {/* Barra inferior pegada al teclado: ubicación y contador de la descripción */}
        <View
          style={[
            styles.bottomToolbar,
            { paddingBottom: spacing.sm + 2 + (tecladoVisible ? 0 : insets.bottom) },
          ]}
        >
          <Pressable
            style={styles.ubicacionBtn}
            hitSlop={6}
            onPress={usarMiUbicacion}
            disabled={buscando}
            accessibilityRole="button"
            accessibilityState={{ busy: buscando }}
          >
            {buscando ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons
                name={usaGps ? 'location' : 'location-outline'}
                size={18}
                color={colors.primary}
              />
            )}
            <Text style={styles.ubicacionBtnText}>
              {buscando ? 'Buscando...' : usaGps ? 'Ubicación del GPS' : 'Usar mi ubicación'}
            </Text>
          </Pressable>

          <Text style={[typography.caption, { color: colors.textTertiary }]}>
            {descripcion.length}/300
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgCard,
  },
  container: {
    flex: 1,
    backgroundColor: colors.bgCard,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderLight,
  },
  cancelText: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  publishBtn: {
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  publishBtnDisabled: {
    backgroundColor: '#E5E5E5',
  },
  publishBtnActive: {
    backgroundColor: colors.primary,
  },
  publishText: {
    fontSize: 14,
    fontWeight: '700',
  },
  publishTextDisabled: {
    color: '#8E8E93',
  },
  publishTextActive: {
    color: '#FFFFFF',
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    padding: spacing.md,
  },
  rootError: {
    ...typography.bodySmall,
    color: colors.danger,
    marginBottom: spacing.md,
  },
  bottomToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderLight,
    backgroundColor: colors.bgCard,
  },
  ubicacionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    height: 36,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
  },
  ubicacionBtnText: {
    ...typography.label,
    color: colors.primaryDark,
  },
});