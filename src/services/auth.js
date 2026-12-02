import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onIdTokenChanged,
  updateProfile,
} from 'firebase/auth';
import { auth } from '../lib/firebase';

// Único archivo de la app que habla con firebase/auth; las pantallas usan estas funciones

// Usuario de Firebase -> modelo de la app
function mapearUsuario(user) {
  if (!user) return null;
  return {
    id: user.uid,
    correo: user.email,
    nombre: user.displayName ?? user.email?.split('@')[0] ?? '',
  };
}

export async function registrar({ nombre, correo, clave }) {
  const { user } = await createUserWithEmailAndPassword(auth, correo, clave);
  await updateProfile(user, { displayName: nombre });
  // updateProfile no dispara onAuthStateChanged y no siempre avisa a los listeners:
  // al forzar un token nuevo salta onIdTokenChanged con el usuario ya con su nombre
  await user.getIdToken(true);
  return mapearUsuario(user);
}

export async function iniciarSesion(correo, clave) {
  const { user } = await signInWithEmailAndPassword(auth, correo, clave);
  return mapearUsuario(user);
}

// Igual que en registrar: el token nuevo hace que la sesión reciba el nombre cambiado
export async function actualizarNombre(nombre) {
  const user = auth.currentUser;
  if (!user) throw new Error('No hay una sesión activa');
  await updateProfile(user, { displayName: nombre });
  await user.getIdToken(true);
}

export function cerrarSesion() {
  return signOut(auth);
}

// Avisa con el usuario mapeado (o null) al abrir la app, al entrar, al salir y
// cada vez que cambia el token. Devuelve la función para dejar de escuchar
export function escucharSesion(callback) {
  return onIdTokenChanged(auth, (user) => callback(mapearUsuario(user)));
}

// El SDK renueva el token solo cuando está por vencer
export async function obtenerToken() {
  return auth.currentUser ? auth.currentUser.getIdToken() : null;
}

// Mensajes para el usuario; los de credenciales son iguales a propósito para
// no revelar si un correo está registrado
export function mensajeDeAuth(error) {
  switch (error?.code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Correo o contraseña incorrectos';
    case 'auth/email-already-in-use':
      return 'No se pudo crear la cuenta. Si ya tienes una, inicia sesión';
    case 'auth/weak-password':
      return 'La contraseña es muy débil';
    case 'auth/network-request-failed':
      return 'Sin conexión. Revisa tu internet e inténtalo de nuevo';
    default:
      return 'Ocurrió un error. Inténtalo de nuevo';
  }
}
