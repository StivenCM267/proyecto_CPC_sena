// Formulario de contacto y newsletter del sitio (públicos: no piden cuenta).
import { API, peticion } from "./authService.js";

const publico = (ruta, datos) => peticion(`${API}${ruta}`, { metodo: "POST", datos });

export const enviarContactoAPI = (datos) => publico("/contacto", datos);
export const suscribirNewsletterAPI = (datos) => publico("/newsletter", datos);
