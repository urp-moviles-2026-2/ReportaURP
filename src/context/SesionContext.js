import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/auth';

const SesionContext = createContext(null);

export function SesionProvider({ children }) {
  // usuario: { id, correo, nombre } o null si no hay sesión
  const [usuario, setUsuario] = useState(null);
  // 'cargando' mientras Firebase revisa si hay una sesión guardada
  const [estado, setEstado] = useState('cargando');

  // Único lugar donde cambia la sesión: login, registro, logout y restaurar
  // llegan por este listener, por eso las pantallas no navegan a mano
  useEffect(() => {
    const dejarDeEscuchar = authService.escucharSesion((nuevoUsuario) => {
      setUsuario(nuevoUsuario);
      setEstado(nuevoUsuario ? 'conSesion' : 'sinSesion');
    });
    return dejarDeEscuchar;
  }, []);

  const value = useMemo(
    () => ({
      usuario,
      estado,
      estaLogueado: estado === 'conSesion',
      iniciarSesion: authService.iniciarSesion,
      registrar: authService.registrar,
      cerrarSesion: authService.cerrarSesion,
    }),
    [usuario, estado]
  );

  return <SesionContext.Provider value={value}>{children}</SesionContext.Provider>;
}

export function useSesion() {
  const contexto = useContext(SesionContext);
  if (!contexto) {
    throw new Error('useSesion debe usarse dentro de <SesionProvider>');
  }
  return contexto;
}
