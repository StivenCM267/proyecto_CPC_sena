import { API, peticion } from "./authService.js";

// Le envía la pregunta (y los últimos mensajes, para que entienda el contexto) al backend de Leo.
// Devuelve { respuesta, acciones: [{ etiqueta, ruta | url }], animo }
export const preguntarALeo = (mensaje, historial = []) =>
  peticion(`${API}/leo`, { metodo: "POST", datos: { mensaje, historial } });
