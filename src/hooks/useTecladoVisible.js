import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

// Con el teclado abierto las barras inferiores no necesitan el margen de la zona segura
export function useTecladoVisible() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const alAbrir = Keyboard.addListener('keyboardDidShow', () => setVisible(true));
    const alCerrar = Keyboard.addListener('keyboardDidHide', () => setVisible(false));
    return () => {
      alAbrir.remove();
      alCerrar.remove();
    };
  }, []);

  return visible;
}
