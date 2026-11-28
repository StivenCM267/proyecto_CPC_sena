const { z } = require("zod");
const { contactoSchema, newsletterSchema } = require("./contacto.schema");
const repository = require("./contacto.repository");

function validar(esquema, accion) {
  return async (req, res) => {
    const validacion = esquema.safeParse(req.body);
    if (!validacion.success) {
      const errores = z.flattenError(validacion.error);
      return res.status(400).json({
        mensaje: Object.values(errores.fieldErrors)[0]?.[0] || "Datos inválidos",
        errores: errores.fieldErrors
      });
    }
    try {
      return res.status(201).json(await accion(validacion.data));
    } catch (error) {
      console.error("Error en contacto:", error.message);
      return res.status(500).json({ mensaje: "Error interno del servidor" });
    }
  };
}

module.exports = {
  contacto: validar(contactoSchema, async (datos) => {
    await repository.insertarMensaje(datos);
    return { mensaje: "¡Gracias! Recibimos tu mensaje y te responderemos pronto." };
  }),
  newsletter: validar(newsletterSchema, async (datos) => {
    await repository.insertarSuscriptor(datos);
    return { mensaje: "¡Listo! Te suscribiste a nuestro boletín." };
  })
};
