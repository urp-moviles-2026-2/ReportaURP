import { View, ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { createStaticNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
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
          <Pressable
            onPress={() => navigation.navigate('Chat')}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Asistente IA"
          >
            <Ionicons name="sparkles-outline" size={22} color={colors.primary} />
          </Pressable>
        ),
      }),
    },
    DetalleReporte: { screen: DetalleReporteScreen },
  },
});

const Tabs = createBottomTabNavigator({
  screenOptions: {
    headerShown: false,
    tabBarShowLabel: false,
    tabBarActiveTintColor: colors.tabActive,
    tabBarInactiveTintColor: colors.tabInactive,
    tabBarStyle: {
      backgroundColor: colors.bgCard,
      borderTopColor: colors.borderLight,
      borderTopWidth: 1,
    },
  },
  screens: {
    InicioTab: {
      screen: InicioStack,
      options: {
        tabBarIcon: ({ color, size, focused }) => (
          <Ionicons name={focused ? 'home' : 'home-outline'} size={size} color={color} />
        ),
      },
    },
    BuscarTab: {
      screen: BuscarScreen,
      options: {
        tabBarIcon: ({ color, size, focused }) => (
          <Ionicons name={focused ? 'search' : 'search-outline'} size={size} color={color} />
        ),
      },
    },
    PerfilTab: {
      screen: PerfilScreen,
      options: {
        tabBarIcon: ({ color, size, focused }) => (
          <Ionicons name={focused ? 'person' : 'person-outline'} size={size} color={color} />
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
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgScreen,
  },
});