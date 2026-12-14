// Pagos con Mercado Pago (backend real). El monto lo calcula el servidor: aquí solo se pide "pagar esta reserva".
import { API, peticion, leerSesion } from "./authService.js";

export const METODO_MERCADO_PAGO = "Mercado Pago";

function token() {
  const sesion = leerSesion();
  if (!sesion) throw Object.assign(new Error("Inicia sesión para continuar."), { status: 401 });
  return sesion.token;
}

// modo: "abono" (30 % del total) o "saldo" (lo que falta por pagar)
export const crearEnlaceMercadoPagoAPI = (ventaId, modo) =>
  peticion(`${API}/pagos/mercadopago/preferencia`, { metodo: "POST", datos: { ventaId, modo }, token: token() });

// Se llama al volver de Mercado Pago: el servidor verifica el pago con Mercado Pago y lo registra como abono
export const confirmarPagoMercadoPagoAPI = (paymentId) =>
  peticion(`${API}/pagos/mercadopago/confirmar`, { metodo: "POST", datos: { paymentId: String(paymentId) }, token: token() });

// Solo se redirige a dominios de Mercado Pago (así un enlace raro nunca nos saca a otro sitio)
const ENLACE_VALIDO = /^https:\/\/([a-z0-9-]+\.)*(mercadopago|mercadolibre)\.[a-z.]+(\/|$)/i;

export async function irAMercadoPago(ventaId, modo) {
  const { urlPago } = await crearEnlaceMercadoPagoAPI(ventaId, modo);
  if (!ENLACE_VALIDO.test(urlPago || "")) throw new Error("El enlace de pago recibido no es válido.");
  window.location.assign(urlPago);
}
