// Cotizaciones: el SERVIDOR calcula precios, descuento, IVA y total (el navegador solo envía qué y cuánto).
import { API, peticion } from "./authService.js";

// datos: { items: [{ id, quantity, note? }], code? }
export const calcularCotizacionAPI = (datos) =>
  peticion(`${API}/cotizaciones/calcular`, { metodo: "POST", datos });
