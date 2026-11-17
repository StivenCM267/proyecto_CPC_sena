const { z } = require("zod");
const { idSchema, editarSchema, crearSchema } = require("./usuarios.schema");
const service = require("./usuarios.service");

function responderError(res, error) {
  console.error("Error en usuarios (admin):", error.message);
  return res.status(error.status || 500).json({
    mensaje: error.status ? error.message : "Error interno del servidor"
  });
}

function datosInvalidos(res, error) {
  return res.status(400).json({
    mensaje: "Datos de usuario inválidos",
    errores: z.flattenError(error).fieldErrors
  });
}

async function listar(req, res) {
  try {
    return res.status(200).json(await service.listar());
  } catch (error) {
    return responderError(res, error);
  }
}

async function directorio(req, res) {
  try {
    return res.status(200).json(await service.directorio());
  } catch (error) {
    return responderError(res, error);
  }
}

async function crear(req, res) {
  const validacion = crearSchema.safeParse(req.body);
  if (!validacion.success) return datosInvalidos(res, validacion.error);

  try {
    const usuario = await service.crear(validacion.data);
    return res.status(201).json({ mensaje: "Usuario creado correctamente", usuario });
  } catch (error) {
    return responderError(res, error);
  }
}

async function editar(req, res) {
  const id = idSchema.safeParse(req.params.id);
  if (!id.success) return res.status(400).json({ mensaje: "Identificador de usuario inválido" });

  const validacion = editarSchema.safeParse(req.body);
  if (!validacion.success) return datosInvalidos(res, validacion.error);

  try {
    const usuario = await service.editar(req.usuarioId, id.data, validacion.data);
    return res.status(200).json({ mensaje: "Usuario actualizado correctamente", usuario });
  } catch (error) {
    return responderError(res, error);
  }
}

module.exports = { listar, directorio, crear, editar };
