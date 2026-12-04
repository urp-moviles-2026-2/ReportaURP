import { View, ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { createStaticNavigation, getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Provider } from 'react-redux';

import InicioScreen from './src/screens/InicioScreen';
import DetalleReporteScreen from './src/screens/DetalleReporteScreen';
import NuevoReporteScreen from './src/screens/NuevoReporteScreen';
import BuscarScreen from './src/screens/BuscarScreen';
import PerfilScreen from './src/screens/PerfilScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegistroScreen from './src/screens/RegistroScreen';
import MisReportesScreen from './src/screens/MisReportesScreen';
import ChatScreen from './src/screens/ChatScreen';
import PerfilUsuarioScreen from './src/screens/PerfilUsuarioScreen';
import NotificacionesScreen from './src/screens/NotificacionesScreen';
import CampanaNotificaciones from './src/components/CampanaNotificaciones';
import BarraPestanas from './src/components/BarraPestanas';

import { store } from './src/store';
import { SesionProvider, useSesion } from './src/context/SesionContext';
import { colors, headerStyle } from './src/theme';

const InicioStack = createNativeStackNavigator({
  screenOptions: headerStyle,
  screens: {
    Inicio: {
      screen: InicioScreen,
      options: ({ navigation }) => ({
        title: 'Reporta URP',
        headerRight: () => (
          <View style={styles.accionesHeader}>
            <CampanaNotificaciones onPress={() => navigation.navigate('Notificaciones')} />
            <Pressable
              onPress={() => navigation.navigate('Chat')}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Asistente IA"
            >
              <Ionicons name="sparkles-outline" size={22} color={colors.primary} />
            </Pressable>
          </View>
        ),
      }),
    },
    DetalleReporte: { screen: DetalleReporteScreen },
  },
});

// Material top tabs con la barra abajo: se cambia de pestaña tocando el icono o
// deslizando el dedo. lazy: cada pestaña se monta la primera vez que se visita, como
// hacían las bottom tabs (Buscar no pide sus 100 reportes al abrir la app)
const ICONO_PESTANA = 24;

const Tabs = createMaterialTopTabNavigator({
  tabBarPosition: 'bottom',
  tabBar: (props) => <BarraPestanas {...props} />,
  screenOptions: {
    lazy: true,
    tabBarShowLabel: false,
    tabBarShowIcon: true,
    tabBarActiveTintColor: colors.tabActive,
    tabBarInactiveTintColor: colors.tabInactive,
    tabBarPressColor: colors.borderLight,
    tabBarIndicator: () => null,
    tabBarStyle: {
      backgroundColor: colors.bgCard,
      elevation: 0,
      shadowOpacity: 0,
    },
    sceneStyle: { backgroundColor: colors.bgScreen },
  },
  screens: {
    InicioTab: {
      screen: InicioStack,
      options: ({ route }) => ({
        // Dentro de un Detalle no se desliza entre pestañas: el gesto queda para volver
        // atrás (iOS) y no se sale del reporte por accidente
        swipeEnabled: (getFocusedRouteNameFromRoute(route) ?? 'Inicio') === 'Inicio',
        tabBarAccessibilityLabel: 'Inicio',
        tabBarIcon: ({ color, focused }) => (
          <Ionicons name={focused ? 'home' : 'home-outline'} size={ICONO_PESTANA} color={color} />
        ),
      }),
    },
    BuscarTab: {
      screen: BuscarScreen,
      options: {
        tabBarAccessibilityLabel: 'Buscar',
        tabBarIcon: ({ color, focused }) => (
          <Ionicons
            name={focused ? 'search' : 'search-outline'}
            size={ICONO_PESTANA}
            color={color}
          />
        ),
      },
    },
    PerfilTab: {
      screen: PerfilScreen,
      options: {
        tabBarAccessibilityLabel: 'Perfil',
        tabBarIcon: ({ color, focused }) => (
          <Ionicons
            name={focused ? 'person' : 'person-outline'}
            size={ICONO_PESTANA}
            color={color}
          />
        ),
      },
    },
  },
});

// Condiciones para la API estática: la app principal solo existe con sesión
const useEstaLogueado = () => useSesion().estado === 'conSesion';
const useNoEstaLogueado = () => useSesion().estado === 'sinSesion';

const RootStack = createNativeStackNavigator({
  screens: {
    Main: { if: useEstaLogueado, screen: Tabs, options: { headerShown: false } },
    NuevoReporte: {
      if: useEstaLogueado,
      screen: NuevoReporteScreen,
      options: { presentation: 'modal', headerShown: false },
    },
    MisReportes: {
      if: useEstaLogueado,
      screen: MisReportesScreen,
      options: { ...headerStyle, title: 'Mis reportes' },
    },
    // Perfil de otro autor, con su propio botón volver sobre el banner
    PerfilUsuario: {
      if: useEstaLogueado,
      screen: PerfilUsuarioScreen,
      options: { headerShown: false },
    },
    // El mismo Detalle, apilado sobre un perfil de otro usuario para volver a él
    Reporte: {
      if: useEstaLogueado,
      screen: DetalleReporteScreen,
      options: { ...headerStyle, title: 'Reporte' },
    },
    // Bandeja de likes, reposts y comentarios recibidos (campana del header de Inicio)
    Notificaciones: {
      if: useEstaLogueado,
      screen: NotificacionesScreen,
      options: { ...headerStyle, title: 'Notificaciones' },
    },
    // El chat usa el modelo de IA y solo existe con sesión iniciada
    Chat: {
      if: useEstaLogueado,
      screen: ChatScreen,
      options: { ...headerStyle, title: 'Asistente IA' },
    },
    Login: {
      if: useNoEstaLogueado,
      screen: LoginScreen,
      options: { headerShown: false },
    },
    Registro: {
      if: useNoEstaLogueado,
      screen: RegistroScreen,
      options: { headerShown: false },
    },
  },
});

const Navigation = createStaticNavigation(RootStack);

// Mientras Firebase restaura la sesión guardada no se muestra ni Login ni la app
function Raiz() {
  const { estado } = useSesion();

  if (estado === 'cargando') {
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return <Navigation />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Provider store={store}>
        <SesionProvider>
          <Raiz />
        </SesionProvider>
      </Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  accionesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgScreen,
  },
});