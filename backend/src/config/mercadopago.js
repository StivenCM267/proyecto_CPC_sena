// Cliente mínimo de Mercado Pago (Checkout Pro). Solo usa fetch (Node 22): no hay que instalar nada.
// Con credenciales de PRUEBA (TEST-...) el dinero es simulado: nunca se cobra a nadie de verdad.
const crypto = require("node:crypto");

const API = "https://api.mercadopago.com";
const error = (mensaje, status) => Object.assign(new Error(mensaje), { status });

const configurado = () => Boolean(process.env.MP_ACCESS_TOKEN);

function accessToken() {
  if (!process.env.MP_ACCESS_TOKEN) {
    throw error("Mercado Pago no está configurado en el servidor (falta MP_ACCESS_TOKEN en el .env).", 503);
  }
  return process.env.MP_ACCESS_TOKEN;
}

async function llamar(ruta, { metodo = "GET", cuerpo } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(API + ruta, {
      method: metodo,
      headers: {
        Authorization: `Bearer ${accessToken()}`,
        "Content-Type": "application/json",
        ...(metodo === "POST" ? { "X-Idempotency-Key": crypto.randomUUID() } : {})
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      signal: AbortSignal.timeout(15000)
    });
  } catch (e) {
    if (e.status) throw e;
    throw error("No se pudo conectar con Mercado Pago. Inténtalo de nuevo.", 502);
  }

  const datos = await respuesta.json().catch(() => ({}));
  if (respuesta.status === 404) throw error("Mercado Pago no encontró ese pago.", 404);
  if (!respuesta.ok) {
    // El detalle va al registro del servidor; al cliente solo le llega un mensaje genérico
    console.error("Mercado Pago respondió", respuesta.status, datos.message || datos.error || "");
    throw error("Mercado Pago rechazó la solicitud.", 502);
  }
  return datos;
}

// Crea la "preferencia" (el carrito que Mercado Pago muestra en su checkout) y devuelve el enlace de pago.
async function crearPreferencia({ titulo, monto, referencia, urlRetorno, urlNotificacion, retornoAutomatico }) {
  const datos = await llamar("/checkout/preferences", {
    metodo: "POST",
    cuerpo: {
      items: [{ id: referencia, title: titulo, quantity: 1, currency_id: "COP", unit_price: monto }],
      external_reference: referencia,
      back_urls: { success: urlRetorno, pending: urlRetorno, failure: urlRetorno },
      statement_descriptor: "CPC TURISMO",
      ...(retornoAutomatico ? { auto_return: "approved" } : {}),
      ...(urlNotificacion ? { notification_url: urlNotificacion } : {})
    }
  });
  // MP_SANDBOX=true usa el enlace "sandbox_init_point" (algunas cuentas de prueba lo piden)
  const enlace = process.env.MP_SANDBOX === "true" ? datos.sandbox_init_point || datos.init_point : datos.init_point;
  if (!datos.id || !enlace) throw error("Mercado Pago no devolvió el enlace de pago.", 502);
  return { id: datos.id, enlace };
}

// La fuente de verdad del pago: se le pregunta SIEMPRE a Mercado Pago, nunca se cree lo que diga el navegador.
const obtenerPago = (idPago) => llamar(`/v1/payments/${encodeURIComponent(idPago)}`);

// Webhook: si defines MP_WEBHOOK_SECRET, solo se aceptan avisos con la firma de Mercado Pago (x-signature).
function firmaValida(req) {
  const secreto = process.env.MP_WEBHOOK_SECRET;
  if (!secreto) return true;
  const cabecera = String(req.headers["x-signature"] || "");
  const ts = /(?:^|,)\s*ts=([^,]+)/.exec(cabecera)?.[1];
  const v1 = /(?:^|,)\s*v1=([^,]+)/.exec(cabecera)?.[1];
  if (!ts || !v1) return false;

  let idDato = String(req.query["data.id"] ?? req.body?.data?.id ?? "");
  if (/^[a-z0-9]+$/i.test(idDato)) idDato = idDato.toLowerCase();
  const manifiesto = `id:${idDato};request-id:${req.headers["x-request-id"] || ""};ts:${ts};`;
  const esperada = crypto.createHmac("sha256", secreto).update(manifiesto).digest("hex");

  const a = Buffer.from(esperada);
  const b = Buffer.from(v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = { configurado, crearPreferencia, obtenerPago, firmaValida };
