// 'Ana María Pérez' -> 'AM'
export function iniciales(nombre = '') {
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join('');
}

// 'ana.perez@urp.edu.pe' -> '@ana.perez'
export function handleDe(correo = '') {
  return `@${correo.split('@')[0]}`;
}
