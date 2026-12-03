// Datos fijos de la agencia y textos que Leo usa. Si algo cambia (teléfono, horario),
// se cambia aquí y en ningún otro lugar. Las reglas salen de docs/REGLAS_DE_NEGOCIO.md.
const { IVA } = require("../config/negocio");

const WHATSAPP_URL = "https://w.app/k0myt7"; // el mismo del formulario de Contacto
const TELEFONO = "+57 322 2323442";
const HORARIO = "lunes a domingo de 7am a 9pm";

// Botones que Leo puede mostrar. `ruta` = página interna; `url` = enlace externo (solo los de esta lista).
const ACCION = {
  catalogo: { etiqueta: "🗺️ Ver planes", ruta: "/catalogo" },
  armar: { etiqueta: "🧩 Arma tu plan", ruta: "/armar-plan" },
  contacto: { etiqueta: "📬 Contacto", ruta: "/#contacto" },
  whatsapp: { etiqueta: "💬 WhatsApp", url: WHATSAPP_URL },
  login: { etiqueta: "🔑 Iniciar sesión", ruta: "/login" },
  recuperar: { etiqueta: "🔁 Recuperar contraseña", ruta: "/recuperar-contrasena" },
  miCuenta: { etiqueta: "👤 Mi cuenta", ruta: "/mi-cuenta" },
  plan: (id) => ({ etiqueta: "👀 Ver el plan", ruta: `/plan/${id}` })
};

const ACCIONES_BASE = [ACCION.catalogo, ACCION.contacto];

const UNIDAD = {
  por_persona: "por persona",
  por_noche: "por noche",
  por_dia: "por día",
  unico: "(precio único)"
};

// Resumen de reglas que se le entrega a la IA para que no invente políticas.
const REGLAS_RESUMEN = `
- Precios en pesos colombianos (COP). Los precios base NO incluyen IVA: al cotizar se suma ${IVA * 100} % sobre (subtotal - descuento).
- Cotizar no necesita cuenta. Reservar, guardar cotizaciones y pagar sí exigen iniciar sesión o crear cuenta.
- La fecha de viaje debe ser posterior a hoy. Al reservar, la venta queda Pendiente y los cupos del plan bajan.
- Estados de la reserva: Pendiente (sin abonos), Parcial (abonos menores al total), Pagada (abonos = total), Cancelada.
- Los abonos los registra el personal de la agencia; nunca superan el total. Elegir "abono del 30 %" al reservar es solo una intención: no cobra nada.
- Cancelar solo se puede si NO hay abonos; al cancelar los cupos vuelven. Si ya hay abonos, la devolución se resuelve directamente con la agencia.
- Se aplica un solo código de descuento por cotización. Los códigos no se publican.
- Quien se registra queda como cliente; si elige colegio y curso queda como estudiante (ve "Mi viaje").
- Prom 11 / Plan Padrino: incluye financiación en cuotas, coordinador exclusivo, seguro viajero, transporte y alojamiento en hoteles seleccionados. Las condiciones por colegio las coordina la agencia.
- Contacto: WhatsApp ${WHATSAPP_URL}, teléfono ${TELEFONO}, atención ${HORARIO}.
`.trim();

module.exports = { WHATSAPP_URL, TELEFONO, HORARIO, ACCION, ACCIONES_BASE, UNIDAD, REGLAS_RESUMEN };
