// Piezas pequeñas para armar las rutas de la especificación sin repetir código.
const { puede } = require("../config/permisos");

const ref = (nombre) => ({ $ref: `#/components/schemas/${nombre}` });
const respuesta = (codigo) => ({ $ref: `#/components/responses/${codigo}` });
const SESION = [{ bearerAuth: [] }];

const cuerpo = (esquema, ejemplo, descripcion) => ({
  required: true,
  ...(descripcion ? { description: descripcion } : {}),
  content: { "application/json": { schema: esquema, ...(ejemplo !== undefined ? { example: ejemplo } : {}) } }
});
const ok = (descripcion, esquema, ejemplo) => ({
  description: descripcion,
  content: { "application/json": { schema: esquema, ...(ejemplo !== undefined ? { example: ejemplo } : {}) } }
});

const parametroId = (nombre = "id", descripcion = "Identificador numérico") => ({
  name: nombre, in: "path", required: true, description: descripcion, schema: { type: "integer", minimum: 1 }
});

// Quiénes pueden hacerlo, leído de la MISMA matriz de permisos que usa el backend (config/permisos.js)
const NOMBRE_ROL = { admin: "administrador", empleado: "empleado" };
const rolesCon = (seccion, accion) =>
  Object.keys(NOMBRE_ROL).filter((r) => puede(r, seccion, accion)).map((r) => NOMBRE_ROL[r]);
const permiso = (seccion, accion) =>
  `\n\n**Permiso requerido:** sección \`${seccion}\` → acción \`${accion}\`. Roles autorizados: **${rolesCon(seccion, accion).join(", ") || "ninguno"}**.`;

// Fecha de viaje de ejemplo. Es fija (no "hoy + N días") para que docs/openapi.json no cambie cada día.
const FECHA_EJEMPLO = "2030-06-15";

module.exports = { ref, respuesta, SESION, cuerpo, ok, parametroId, permiso, rolesCon, FECHA_EJEMPLO };
