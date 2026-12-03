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
