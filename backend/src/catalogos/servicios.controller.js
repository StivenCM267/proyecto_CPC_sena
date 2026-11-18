const { z } = require("zod");
const { idSchema } = require("./catalogos.schema");
const { TIPOS } = require("./servicios.config");
const { ESQUEMAS_CREAR, ESQUEMAS_EDITAR } = require("./servicios.schema");
const service = require("./servicios.service");

function responderError(res, error) {
  console.error("Error en servicios:", error.message);
  return res.status(error.status || 500).json({
    mensaje: error.status ? error.message : "Error interno del servidor"
  });
}

function datosInvalidos(res, error) {
  const errores = z.flattenError(error);
  const primero = Object.values(errores.fieldErrors)[0]?.[0] || errores.formErrors[0];
  return res.status(400).json({ mensaje: primero || "Datos inválidos", errores: errores.fieldErrors });
}

async function listar(req, res) {
  try {
    return res.status(200).json({ registros: await service.listar() });
  } catch (error) {
    return responderError(res, error);
  }
}

async function crear(req, res) {
  const tipo = req.body?.tipo_item;
  if (!TIPOS.includes(tipo)) {
    return res.status(400).json({ mensaje: "Tipo de servicio inválido", errores: { tipo_item: ["Tipo de servicio inválido"] } });
  }

  const validacion = ESQUEMAS_CREAR[tipo].safeParse(req.body);
  if (!validacion.success) return datosInvalidos(res, validacion.error);

  try {
    const registro = await service.crear(validacion.data);
    return res.status(201).json({ mensaje: "Servicio creado correctamente", registro });
  } catch (error) {
    return responderError(res, error);
  }
}

async function editar(req, res) {
  const id = idSchema.safeParse(req.params.id);
  if (!id.success) return res.status(400).json({ mensaje: "Identificador inválido" });

  try {
    // El tipo es el del servicio guardado: define qué campos de detalle se aceptan
    const actual = await service.obtener(id.data);
    if (!actual) return res.status(404).json({ mensaje: "No se encontró el servicio" });

    const validacion = ESQUEMAS_EDITAR[actual.tipo_item].safeParse(req.body);
    if (!validacion.success) return datosInvalidos(res, validacion.error);

    const registro = await service.editar(id.data, validacion.data);
    return res.status(200).json({ mensaje: "Servicio actualizado correctamente", registro });
  } catch (error) {
    return responderError(res, error);
  }
}

module.exports = { listar, crear, editar };
