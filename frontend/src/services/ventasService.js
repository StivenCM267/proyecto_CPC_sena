// Cotizaciones guardadas, reservas, abonos, ajustes de venta, portal y boletas (backend real).
import { API, peticion } from "./authService.js";

const post = (ruta, token, datos) => peticion(`${API}${ruta}`, { metodo: "POST", datos, token });

// Cliente / estudiante
export const guardarCotizacionAPI = (token, datos) => post("/cotizaciones", token, datos);
export const reservarAPI = (token, datos) => post("/ventas", token, datos);
export const cancelarVentaAPI = (token, id) => post(`/ventas/${id}/cancelar`, token);
export const portalAPI = (token) => peticion(`${API}/portal`, { token });
export const crearBoletaAPI = (token, code) => post("/boletas", token, { code });

// Personal (panel)
export const registrarAbonoAPI = (token, idVenta, datos) => post(`/admin/ventas/${idVenta}/abonos`, token, datos);
export const agregarLineaAPI = (token, idVenta, datos) => post(`/admin/ventas/${idVenta}/lineas`, token, datos);
export const editarLineaAPI = (token, idVenta, idDetalle, datos) =>
  peticion(`${API}/admin/ventas/${idVenta}/lineas/${idDetalle}`, { metodo: "PATCH", datos, token });
export const quitarLineaAPI = (token, idVenta, idDetalle) =>
  peticion(`${API}/admin/ventas/${idVenta}/lineas/${idDetalle}`, { metodo: "DELETE", token });
