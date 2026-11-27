const { z } = require("zod");
const schemas = require("./ventas.schema");
const service = require("./ventas.service");

function responderError(res, error) {
  console.error("Error en ventas:", error.message);
  return res.status(error.status || 500).json({
    mensaje: error.status ? error.message : "Error interno del servidor"
  });
}

// Valida el cuerpo y ejecuta; así cada controlador es una línea
function manejar(esquema, accion, estadoOk = 200) {
  return async (req, res) => {
    const validacion = esquema ? esquema.safeParse(req.body) : { success: true, data: {} };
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

const idDe = (req, nombre = "id") => {
  const r = schemas.idSchema.safeParse(req.params[nombre]);
  if (!r.success) throw Object.assign(new Error("Identificador inválido"), { status: 400 });
  return r.data;
};

module.exports = {
  guardarCotizacion: manejar(schemas.guardarCotizacionSchema, (req, d) => service.guardarCotizacion(req.usuario, d), 201),
  reservar: manejar(schemas.reservarSchema, (req, d) => service.reservar(req.usuario, d), 201),
  cancelar: manejar(null, (req) => service.cancelarVenta(req.usuario, idDe(req))),
  portal: manejar(null, (req) => service.portal(req.usuario)),
  crearBoleta: manejar(schemas.boletaSchema, (req, d) => service.crearBoleta(req.usuario, d.code), 201),
  registrarAbono: manejar(schemas.abonoSchema, (req, d) => service.registrarAbono(req.usuario, idDe(req), d), 201),
  agregarLinea: manejar(schemas.agregarLineaSchema, (req, d) => service.ajustarVenta(req.usuario, idDe(req), { tipo: "agregar", datos: d }), 201),
  editarLinea: manejar(schemas.editarLineaSchema, (req, d) =>
    service.ajustarVenta(req.usuario, idDe(req), { tipo: "editar", idDetalle: idDe(req, "idDetalle"), datos: d })),
  quitarLinea: manejar(null, (req) => service.ajustarVenta(req.usuario, idDe(req), { tipo: "quitar", idDetalle: idDe(req, "idDetalle") }))
};
