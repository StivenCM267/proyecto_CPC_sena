const { z } = require("zod");
const { preguntaSchema } = require("./leo.schema");
const service = require("./leo.service");

async function preguntar(req, res) {
  const validacion = preguntaSchema.safeParse(req.body);
  if (!validacion.success) {
    const errores = z.flattenError(validacion.error);
    return res.status(400).json({ mensaje: Object.values(errores.fieldErrors)[0]?.[0] || "Datos inválidos", errores: errores.fieldErrors });
  }
  try {
    const { respuesta, acciones, animo, origen } = await service.responder(validacion.data);
    return res.json({ respuesta, acciones, animo, origen });
  } catch (error) {
    console.error("Error en Leo:", error.message);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
}

module.exports = { preguntar };
