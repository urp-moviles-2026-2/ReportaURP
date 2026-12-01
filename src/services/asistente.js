import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import { app } from '../lib/firebase';
import { FUNCIONALIDADES } from '../ai/funcionalidades';

// Único archivo que habla con el modelo. Firebase AI Logic hace de intermediario:
// la app no guarda ninguna clave de Gemini, solo la configuración de Firebase.

const MODELO = process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-3.5-flash-lite';
const MAX_HISTORIAL = 10;

const listaFuncionalidades = FUNCIONALIDADES.map(
  (f) => `- ${f.titulo}: ${f.descripcion}`
).join('\n');

export const PROMPT_SISTEMA = `Eres el asistente de Reporta URP, la app de la Universidad Ricardo Palma para reportar incidencias en el campus (luminarias, agua, equipos y otros).

Responde siempre en español, con frases cortas: máximo 4 frases o una lista corta. No uses Markdown (nada de asteriscos, almohadillas ni negritas); para listas usa guiones simples.

Estas son las ÚNICAS funcionalidades de la app:
${listaFuncionalidades}

Reglas:
- Si preguntan qué se puede hacer en la app, responde con la lista de funcionalidades de arriba.
- Solo ofrece lo que está en esa lista. Nunca inventes funcionalidades, pantallas ni botones.
- Si piden algo que la app no hace, dilo claramente y sugiere la funcionalidad más cercana de la lista.
- Si la pregunta no tiene que ver con la app, responde con amabilidad que solo puedes ayudar con Reporta URP.`;

// Se crea al primer uso para que importar este archivo no haga ninguna llamada
let modelo = null;

function obtenerModelo() {
  if (!modelo) {
    const ai = getAI(app, { backend: new GoogleAIBackend() });
    modelo = getGenerativeModel(ai, {
      model: MODELO,
      systemInstruction: PROMPT_SISTEMA,
      generationConfig: { temperature: 0.2, maxOutputTokens: 300 },
    });
  }
  return modelo;
}

// Últimos mensajes, empezando siempre por uno del usuario (el modelo lo exige)
function recortarHistorial(historial) {
  const recientes = historial.slice(-MAX_HISTORIAL);
  const inicio = recientes.findIndex((m) => m.rol === 'usuario');
  return inicio === -1 ? [] : recientes.slice(inicio);
}

// historial: [{ rol: 'usuario' | 'asistente', texto }], el último es la pregunta actual
export async function preguntar(historial) {
  const contents = recortarHistorial(historial).map((m) => ({
    role: m.rol === 'usuario' ? 'user' : 'model',
    parts: [{ text: m.texto }],
  }));

  if (contents.length === 0) {
    throw new Error('No hay ningún mensaje del usuario para enviar');
  }

  try {
    const resultado = await obtenerModelo().generateContent({ contents });
    const texto = resultado.response.text().trim();
    if (!texto) throw new Error('El modelo devolvió una respuesta vacía');
    return texto;
  } catch (error) {
    console.log('Error del asistente:', error?.code ?? error?.message ?? error);
    // Se relanza para que la pantalla muestre su mensaje de error
    throw error;
  }
}
