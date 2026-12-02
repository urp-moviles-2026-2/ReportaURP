import { z } from 'zod';

// Se limpia antes de validar para que ' Ana@URP.edu.pe ' cuente como el mismo correo
const correo = z
  .string()
  .trim()
  .min(1, 'Ingresa tu correo')
  .toLowerCase()
  .pipe(z.email('Ingresa un correo válido'));

export const loginSchema = z.object({
  correo,
  // En el login no se exige el mínimo: eso se valida al crear la cuenta
  clave: z.string().min(1, 'Ingresa tu contraseña'),
});

export const loginVacio = { correo: '', clave: '' };

// También lo usa Editar perfil
export const nombreSchema = z
  .string()
  .trim()
  .min(2, 'El nombre debe tener al menos 2 caracteres')
  .max(40, 'El nombre no puede pasar de 40 caracteres');

const camposRegistro = z.object({
  nombre: nombreSchema,
  correo,
  // Firebase pide mínimo 6; nosotros pedimos 8
  clave: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
  confirmarClave: z.string().min(1, 'Confirma tu contraseña'),
});

// En zod 4 un refine de objeto no corre si algún campo falla (por ejemplo el nombre).
// Con `when` la regla corre apenas clave y confirmarClave son válidas por sí solas
const soloClaves = camposRegistro.pick({ clave: true, confirmarClave: true });

export const registroSchema = camposRegistro.refine(
  (datos) => datos.clave === datos.confirmarClave,
  {
    message: 'Las contraseñas no coinciden',
    path: ['confirmarClave'],
    when: (payload) => soloClaves.safeParse(payload.value).success,
  }
);

export const registroVacio = { nombre: '', correo: '', clave: '', confirmarClave: '' };
