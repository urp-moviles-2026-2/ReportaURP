import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Las variables salen del .env local (ver .env.example); Expo las inyecta al compilar
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Con la recarga en caliente este módulo se vuelve a ejecutar: si el app ya existe
// se reutiliza, porque llamar initializeAuth dos veces lanza auth/already-initialized
const yaIniciada = getApps().length > 0;

// Se exporta para servicios que la necesitan (por ejemplo el asistente de IA)
export const app = yaIniciada ? getApp() : initializeApp(firebaseConfig);

export const auth = yaIniciada
  ? getAuth(app)
  : initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });

export const db = getFirestore(app);
