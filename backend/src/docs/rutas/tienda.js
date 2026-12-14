// Parte pública y del cliente: catálogo, cotizaciones, reservas, portal, boletas y contacto.
const { ref, respuesta, SESION, cuerpo, ok, parametroId, FECHA_EJEMPLO } = require("../ayudas");

const lineaEjemplo = { id: 2, name: "Cartagena Histórica", type: "PLAN", quantity: 2, price: 550000, total: 1100000, discount: 0, unit: "por_persona", destination: 1, note: "" };

module.exports = () => ({
  "/catalogo/publico": {
    get: {
      tags: ["Catálogo público"], summary: "Catálogo para el sitio (destinos, servicios, colegios...)", operationId: "catalogoPublico", security: [],
      description: "No necesita sesión. Solo trae lo que el sitio público muestra: **nunca** incluye los códigos de descuento.",
      responses: { 200: ok("Catálogo", ref("CatalogoPublico")) }
    }
  },

  "/cotizaciones/calcular": {
    post: {
      tags: ["Cotizaciones"], summary: "Calcular una cotización (sin sesión)", operationId: "calcularCotizacion", security: [],
      description:
        "El navegador solo manda **qué servicios y cuántos** (y un código). El servidor busca los precios en la base de datos y calcula:\n\n" +
        "`subtotal` → `descuento = subtotal × %código` → `IVA = (subtotal − descuento) × 5 %` → `total = subtotal − descuento + IVA`.\n\n" +
        "**Si el cliente envía `price` o `total`, se ignoran** (Zod descarta los campos desconocidos): no se puede manipular el precio. " +
        "Ejemplo: 2 × plan de $550.000 con `PROM11` (10 %) → total **$1.039.500**.",
      requestBody: cuerpo(ref("CalcularCotizacion"), { items: [{ id: 2, quantity: 2 }], code: "PROM11" }),
      responses: {
        200: ok("Cotización calculada", ref("CalculoCotizacion"), { items: [lineaEjemplo], subtotal: 1100000, discount: 110000, tax: 49500, total: 1039500, code: "PROM11", rate: 0.1, taxRate: 0.05 }),
        400: respuesta("Invalido"), 409: respuesta("Conflicto")
      }
    }
  },
  "/cotizaciones": {
    post: {
      tags: ["Cotizaciones"], summary: "Guardar una cotización", operationId: "guardarCotizacion", security: SESION,
      description: "Requiere sesión. Congela los precios y el IVA al momento de guardar. La fecha de viaje es opcional hasta que se reserva.",
      requestBody: cuerpo(ref("GuardarCotizacion"), { items: [{ id: 2, quantity: 1 }, { id: 6, quantity: 2 }], code: "CPC2026" }),
      responses: { 201: ok("Cotización guardada", ref("CotizacionGuardada")), 400: respuesta("Invalido"), 401: respuesta("NoAutenticado"), 409: respuesta("Conflicto") }
    }
  },

  "/ventas": {
    post: {
      tags: ["Ventas y reservas"], summary: "Reservar", operationId: "reservar", security: SESION,
      description:
        "En **una sola transacción** crea la cotización confirmada, la venta (estado *pendiente*), los detalles y las reservas, y **descuenta los cupos** del plan con un bloqueo de fila (`SELECT ... FOR UPDATE`): si dos personas reservan el último cupo a la vez, solo una lo consigue.\n\n" +
        "La fecha de viaje debe ser posterior a hoy. Los precios los calcula el servidor.",
      requestBody: cuerpo(ref("Reservar"), { items: [{ id: 2, quantity: 2 }], code: "PROM11", date: FECHA_EJEMPLO, paymentMode: "abono", paymentMethod: "Nequi" }),
      responses: { 201: ok("Reserva creada", ref("VentaReservada")), 400: respuesta("Invalido"), 401: respuesta("NoAutenticado"), 404: respuesta("NoEncontrado"), 409: respuesta("Conflicto") }
    }
  },
  "/ventas/{id}/cancelar": {
    post: {
      tags: ["Ventas y reservas"], summary: "Cancelar una reserva", operationId: "cancelarVenta", security: SESION, parameters: [parametroId("id", "Id de la venta")],
      description: "Puede cancelar el dueño de la venta o el personal. **Solo si no tiene abonos** (`409` si los tiene). Los cupos regresan al plan.",
      responses: { 200: ok("Reserva cancelada", ref("Ok")), 401: respuesta("NoAutenticado"), 404: respuesta("NoEncontrado"), 409: respuesta("Conflicto") }
    }
  },
  "/portal": {
    get: {
      tags: ["Ventas y reservas"], summary: "Mi cuenta: ventas, cotizaciones, abonos y boletas", operationId: "portal", security: SESION,
      description: "Todo lo del usuario en una sola petición. Cada cliente ve **únicamente lo suyo**.",
      responses: { 200: ok("Datos del portal", ref("Portal")), 401: respuesta("NoAutenticado") }
    }
  },
  "/boletas": {
    post: {
      tags: ["Ventas y reservas"], summary: "Registrar una boleta", operationId: "crearBoleta", security: SESION,
      description: "Código de 4 a 40 caracteres (letras, números y guion), siempre en mayúsculas y único. Queda pendiente de verificación.",
      requestBody: cuerpo(ref("Boleta"), { code: "CPC-2026-0001" }),
      responses: { 201: ok("Boleta registrada", ref("Ok")), 400: respuesta("Invalido"), 401: respuesta("NoAutenticado"), 409: respuesta("Conflicto") }
    }
  },

  "/pagos/mercadopago/preferencia": {
    post: {
      tags: ["Pagos (Mercado Pago)"], summary: "Crear el enlace de pago de una reserva", operationId: "crearPreferenciaMercadoPago", security: SESION,
      description:
        "Solo el **dueño** de la reserva. El servidor calcula el monto (**nunca** se manda): `abono` = 30 % del total (sin pasar del saldo) o `saldo` = lo que falta. " +
        "Devuelve `urlPago`: el navegador debe ir a ese enlace para pagar en Mercado Pago.\n\n" +
        "Con credenciales de prueba (`TEST-...`) el pago es simulado. `503` si el servidor no tiene `MP_ACCESS_TOKEN`.",
      requestBody: cuerpo(ref("PreferenciaMercadoPago"), { ventaId: 1, modo: "abono" }),
      responses: {
        201: ok("Enlace de pago creado", ref("EnlaceMercadoPago"), { ventaId: 1, modo: "abono", monto: 173250, preferenciaId: "123456789-abcd", urlPago: "https://www.mercadopago.com.co/checkout/v1/redirect?pref_id=123456789-abcd" }),
        400: respuesta("Invalido"), 401: respuesta("NoAutenticado"), 404: respuesta("NoEncontrado"), 409: respuesta("Conflicto")
      }
    }
  },
  "/pagos/mercadopago/confirmar": {
    post: {
      tags: ["Pagos (Mercado Pago)"], summary: "Confirmar un pago al volver de Mercado Pago", operationId: "confirmarPagoMercadoPago", security: SESION,
      description:
        "El sitio manda el `payment_id` que trae la URL de retorno. El servidor **le pregunta a Mercado Pago** por ese pago (no confía en el navegador) y, si está `approved`, " +
        "lo registra como **abono** y recalcula el estado de la venta. Es **idempotente**: confirmar dos veces el mismo pago no crea dos abonos (`yaRegistrado: true`).",
      requestBody: cuerpo(ref("ConfirmarPagoMercadoPago"), { paymentId: "1234567890" }),
      responses: {
        200: ok("Resultado del pago", ref("ResultadoPagoMercadoPago"), { ventaId: 1, paymentId: "1234567890", estado: "approved", detalle: "accredited", monto: 173250, aplicado: true, yaRegistrado: false, saldo: 404250, estadoVenta: "parcial" }),
        400: respuesta("Invalido"), 401: respuesta("NoAutenticado"), 404: respuesta("NoEncontrado"), 409: respuesta("Conflicto")
      }
    }
  },
  "/pagos/mercadopago/webhook": {
    post: {
      tags: ["Pagos (Mercado Pago)"], summary: "Aviso automático de Mercado Pago (webhook)", operationId: "webhookMercadoPago", security: [],
      description:
        "Lo llama **Mercado Pago**, no el sitio. No necesita sesión: el servidor vuelve a consultar el pago a Mercado Pago antes de registrar nada. " +
        "Si defines `MP_WEBHOOK_SECRET`, exige la firma `x-signature` (`401` si no coincide). Solo funciona con una URL pública (`MP_NOTIFICATION_URL`); en local el regreso del cliente ya confirma el pago.",
      requestBody: { required: false, content: { "application/json": { schema: { type: "object", additionalProperties: true }, example: { type: "payment", data: { id: "1234567890" } } } } },
      responses: { 200: ok("Aviso recibido", ref("Ok")), 401: { description: "La firma `x-signature` no coincide (solo se revisa si `MP_WEBHOOK_SECRET` está definido)." } }
    }
  },

  "/contacto": {
    post: {
      tags: ["Contacto y boletín"], summary: "Enviar un mensaje de contacto", operationId: "contacto", security: [],
      description: "Público, con límite de envíos por IP (`429`).",
      requestBody: cuerpo(ref("Contacto"), { name: "Ana Pérez", email: "ana@example.com", subject: "Planes", message: "Quisiera información sobre los planes a Cartagena." }),
      responses: { 201: ok("Mensaje recibido", ref("Mensaje"), { mensaje: "¡Gracias! Recibimos tu mensaje y te responderemos pronto." }), 400: respuesta("Invalido"), 429: respuesta("DemasiadosIntentos") }
    }
  },
  "/newsletter": {
    post: {
      tags: ["Contacto y boletín"], summary: "Suscribirse al boletín", operationId: "newsletter", security: [],
      description: "Público. El mismo correo no se duplica y **no se avisa si ya estaba suscrito** (para no revelar quién lo está).",
      requestBody: cuerpo(ref("Newsletter"), { name: "Ana", email: "ana@example.com" }),
      responses: { 201: ok("Suscripción recibida", ref("Mensaje"), { mensaje: "¡Listo! Te suscribiste a nuestro boletín." }), 400: respuesta("Invalido"), 429: respuesta("DemasiadosIntentos") }
    }
  }
});
