import { useCallback, useEffect, useMemo, useState } from 'react';
import { Animated, Easing } from 'react-native';

// Micro-animaciones de los iconos de AccionesReporte. Todas usan el driver nativo
// (solo transform), así no pasan por JS en cada frame y el feed sigue fluido
const TIPOS = {
  // Like: escala 1 -> 1.3 -> 1, unos 250 ms
  rebote: {
    reposo: 1,
    animar: (v) =>
      Animated.sequence([
        Animated.timing(v, {
          toValue: 1.3,
          duration: 90,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(v, { toValue: 1, speed: 40, bounciness: 8, useNativeDriver: true }),
      ]),
    transform: (v) => [{ scale: v }],
  },
  // Repost: una vuelta completa en 300 ms
  giro: {
    reposo: 0,
    animar: (v) =>
      Animated.timing(v, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    transform: (v) => [
      { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
    ],
  },
  // Guardar: sube 5 px y vuelve con un pequeño rebote
  salto: {
    reposo: 0,
    animar: (v) =>
      Animated.sequence([
        Animated.timing(v, {
          toValue: -5,
          duration: 90,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(v, { toValue: 0, speed: 30, bounciness: 10, useNativeDriver: true }),
      ]),
    transform: (v) => [{ translateY: v }],
  },
};

// tipo: 'rebote' | 'giro' | 'salto' (o null, sin animación). activo: estado actual de la
// acción. Devuelve el estilo para un Animated.View y disparar(), que se llama solo desde
// la pulsación del usuario: cargar, recargar o montar la tarjeta nunca anima. Si el
// estado deja de estar activo (quitar el like o el revert de una acción que falló), la
// animación se corta y el icono vuelve a reposo
export function useAnimacionIcono(tipo, activo) {
  const config = tipo ? TIPOS[tipo] : null;
  const [valor] = useState(() => new Animated.Value(config?.reposo ?? 0));

  const disparar = useCallback(() => {
    if (!config) return;
    valor.stopAnimation();
    valor.setValue(config.reposo);
    config.animar(valor).start(({ finished }) => {
      // El giro termina en 360°: se vuelve a 0 sin que se note
      if (finished) valor.setValue(config.reposo);
    });
  }, [config, valor]);

  useEffect(() => {
    if (!activo && config) {
      valor.stopAnimation();
      valor.setValue(config.reposo);
    }
  }, [activo, config, valor]);

  const estilo = useMemo(
    () => (config ? { transform: config.transform(valor) } : null),
    [config, valor]
  );

  return { estilo, disparar };
}
