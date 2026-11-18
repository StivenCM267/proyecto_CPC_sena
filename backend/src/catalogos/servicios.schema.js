const { z } = require("zod");
const { validadorCampo } = require("./catalogos.schema");
const { BASE, SUBTIPOS } = require("./servicios.config");

const PREFIJO = "ext_"; // así llegan y salen los campos de detalle

function campos(definicion, { crear }) {
  const forma = {};
  for (const [nombre, c] of Object.entries(definicion)) {
    let v = validadorCampo(c);
    if (crear) {
      if (c.porDefecto !== undefined) v = v.default(c.porDefecto);
      else if (!c.requerido) v = v.optional();
    } else {
      v = v.optional();
    }
    forma[nombre] = v;
  }
  return forma;
}

function camposDetalle(tipo, opciones) {
  const sub = SUBTIPOS[tipo];
  const todos = { ...sub.campos, ...(sub.virtuales || {}) };
  return Object.fromEntries(
    Object.entries(campos(todos, opciones)).map(([n, v]) => [PREFIJO + n, v])
  );
}

// Crear: el tipo manda qué campos de detalle se exigen
const ESQUEMAS_CREAR = Object.fromEntries(
  Object.keys(SUBTIPOS).map((tipo) => [
    tipo,
    z.object({ ...campos(BASE, { crear: true }), ...camposDetalle(tipo, { crear: true }) })
  ])
);

// Editar: parcial; el tipo es el del servicio que ya existe en la base de datos
const ESQUEMAS_EDITAR = Object.fromEntries(
  Object.keys(SUBTIPOS).map((tipo) => [
    tipo,
    z.object({ ...campos(BASE, { crear: false }), ...camposDetalle(tipo, { crear: false }) })
      .refine((d) => Object.values(d).some((x) => x !== undefined), {
        message: "No hay datos para actualizar"
      })
  ])
);

module.exports = { ESQUEMAS_CREAR, ESQUEMAS_EDITAR, PREFIJO };
