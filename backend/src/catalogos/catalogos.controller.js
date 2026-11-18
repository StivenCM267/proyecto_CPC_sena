const { z } = require("zod");
const { ESQUEMAS, idSchema } = require("./catalogos.schema");
const service = require("./catalogos.service");

function responderError(res, error) {
  console.error("Error en catálogos:", error.message);
  return res.status(error.status || 500).json({
    mensaje: error.status ? error.message : "Error interno del servidor"
  });
}

function datosInvalidos(res, error) {
  const errores = z.flattenError(error);
  // Mensaje legible: el primer error de campo, o el general
  const primero = Object.values(errores.fieldErrors)[0]?.[0] || errores.formErrors[0];
  return res.status(400).json({
    mensaje: primero || "Datos inválidos",
    errores: errores.fieldErrors
  });
}

async function listarTodo(req, res) {
  try {
    return res.status(200).json(await service.listarVisibles(req.rol));
  } catch (error) {
    return responderError(res, error);
  }
}

async function listar(req, res) {
  try {
    return res.status(200).json({ registros: await service.listar(req.seccion) });
  } catch (error) {
    return responderError(res, error);
  }
}

async function crear(req, res) {
  const validacion = ESQUEMAS[req.seccion].crear.safeParse(req.body);
  if (!validacion.success) return datosInvalidos(res, validacion.error);

  try {
    const registro = await service.crear(req.seccion, validacion.data);
    return res.status(201).json({ mensaje: "Registro creado correctamente", registro });
  } catch (error) {
    return responderError(res, error);
  }
}

async function editar(req, res) {
  const id = idSchema.safeParse(req.params.id);
  if (!id.success) return res.status(400).json({ mensaje: "Identificador inválido" });

  const validacion = ESQUEMAS[req.seccion].editar.safeParse(req.body);
  if (!validacion.success) return datosInvalidos(res, validacion.error);

  try {
    const registro = await service.editar(req.seccion, id.data, validacion.data);
    return res.status(200).json({ mensaje: "Registro actualizado correctamente", registro });
  } catch (error) {
    return responderError(res, error);
  }
}

async function publico(req, res) {
  try {
    return res.status(200).json(await service.listarPublico());
  } catch (error) {
    return responderError(res, error);
  }
}

module.exports = { listarTodo, listar, crear, editar, publico };
