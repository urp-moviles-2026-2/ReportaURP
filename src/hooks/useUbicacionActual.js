import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import * as Location from 'expo-location';

const ESPERA_MAXIMA_MS = 15000;
const TEXTO_SIN_DIRECCION = 'Ubicación actual';

// getCurrentPositionAsync no tiene timeout propio y puede tardar varios segundos
function conEsperaMaxima(promesa) {
  let temporizador;
  const limite = new Promise((_, rechazar) => {
    temporizador = setTimeout(() => rechazar(new Error('El GPS tardó demasiado')), ESPERA_MAXIMA_MS);
  });
  return Promise.race([promesa, limite]).finally(() => clearTimeout(temporizador));
}

// 'Av. Benavides 5440, Santiago de Surco, Lima' con lo que devuelva el geocoder
function textoDeDireccion(direccion) {
  if (!direccion) return TEXTO_SIN_DIRECCION;
  const calle = [direccion.street, direccion.streetNumber].filter(Boolean).join(' ');
  const partes = [calle || direccion.name, direccion.district || direccion.subregion, direccion.city];
  const texto = [...new Set(partes.filter(Boolean))].join(', ');
  return texto || direccion.formattedAddress || TEXTO_SIN_DIRECCION;
}

// Pide la ubicación solo cuando el usuario toca el botón. Devuelve { texto, lat, lng }
// o null si no hay permiso o el GPS falla; en ese caso avisa y el campo sigue a mano
export function useUbicacionActual() {
  const [buscando, setBuscando] = useState(false);

  const obtener = useCallback(async () => {
    setBuscando(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Sin permiso de ubicación', 'Escríbela a mano en el campo Ubicación.');
        return null;
      }

      const posicion = await conEsperaMaxima(
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
      );
      const { latitude: lat, longitude: lng } = posicion.coords;

      // Sin dirección igual sirven las coordenadas; el texto queda genérico
      let texto = TEXTO_SIN_DIRECCION;
      try {
        const [direccion] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        texto = textoDeDireccion(direccion);
      } catch (error) {
        console.log('Sin dirección para la ubicación:', error?.message ?? error);
      }

      return { texto, lat, lng };
    } catch (error) {
      console.log('Error de ubicación:', error?.message ?? error);
      Alert.alert('No se pudo obtener tu ubicación', 'Escríbela a mano en el campo Ubicación.');
      return null;
    } finally {
      setBuscando(false);
    }
  }, []);

  return { buscando, obtener };
}
