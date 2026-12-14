const { z } = require("zod");
const schemas = require("./pagos.schema");
const service = require("./pagos.service");
const { firmaValida } = require("../config/mercadopago");

function responderError(res, error) {
  console.error("Error en pagos:", error.message);
  return res.status(error.status || 500).json({ mensaje: error.status ? error.message : "Error interno del servidor" });
}

function manejar(esquema, accion, estadoOk = 200) {
  return async (req, res) => {
    const validacion = esquema.safeParse(req.body);
    if (!validacion.success) {
      const errores = z.flattenError(validacion.error);
      const primero = Object.values(errores.fieldErrors)[0]?.[0] || errores.formErrors[0];
      return res.status(400).json({ mensaje: primero || "Datos inválidos", errores: errores.fieldErrors });
    }
    try {
      return res.status(estadoOk).json(await accion(req, validacion.data));
    } catch (error) {
      return responderError(res, error);
    }
  };
}

// Aviso automático de Mercado Pago. Responde 200 salvo que valga la pena que Mercado Pago lo reintente
// (error nuestro o de Mercado Pago, 5xx); los avisos que no sirven (pago ajeno, de prueba, saldo) no se reintentan.
async function webhook(req, res) {
  if (!firmaValida(req)) return res.status(401).json({ mensaje: "Firma inválida" });

  const tipo = req.body?.type || req.query.type || req.query.topic;
  const id = String(req.body?.data?.id ?? req.query["data.id"] ?? req.query.id ?? "");
  if (tipo !== "payment" || !/^\d{3,20}$/.test(id)) return res.status(200).json({ ok: true, ignorado: true });

  try {
    const r = await service.procesarNotificacion(id);
    return res.status(200).json({ ok: true, aplicado: r.aplicado });
  } catch (error) {
    if (error.status && error.status < 500) {
      console.error("Aviso de Mercado Pago ignorado:", error.message);
      return res.status(200).json({ ok: true, ignorado: true });
    }
    return responderError(res, error);
  }
}

module.exports = {
  crearPreferencia: manejar(schemas.preferenciaSchema, (req, d) => service.crearPreferencia(req.usuario, d), 201),
  confirmar: manejar(schemas.confirmarSchema, (req, d) => service.confirmarPago(req.usuario, d.paymentId)),
  webhook
};
