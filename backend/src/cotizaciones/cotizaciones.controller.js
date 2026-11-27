const { z } = require("zod");
const { calcularSchema } = require("./cotizaciones.schema");
const service = require("./cotizaciones.service");

async function calcular(req, res) {
  const validacion = calcularSchema.safeParse(req.body);

  if (!validacion.success) {
    const errores = z.flattenError(validacion.error);
    const primero = Object.values(errores.fieldErrors)[0]?.[0] || errores.formErrors[0];
    return res.status(400).json({ mensaje: primero || "Datos inválidos", errores: errores.fieldErrors });
  }

  try {
    return res.status(200).json(await service.calcularCotizacion(validacion.data));
  } catch (error) {
    console.error("Error al calcular cotización:", error.message);
    return res.status(error.status || 500).json({
      mensaje: error.status ? error.message : "Error interno del servidor"
    });
  }
}

module.exports = { calcular };
