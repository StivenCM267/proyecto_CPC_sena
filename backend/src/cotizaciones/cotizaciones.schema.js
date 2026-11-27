const { z } = require("zod");
const { MIN_SERVICIOS, MAX_SERVICIOS, MIN_CANTIDAD, MAX_CANTIDAD } = require("../config/negocio");

// El cliente solo dice QUÉ servicios y CUÁNTOS (y un código). Nunca precios ni totales:
// si los envía, se ignoran (Zod descarta los campos que no están aquí).
const lineaSchema = z.object({
  id: z.coerce.number("Servicio inválido").int("Servicio inválido").positive("Servicio inválido"),
  quantity: z.coerce
    .number("Cantidad inválida")
    .int(`La cantidad debe ser un número entero de ${MIN_CANTIDAD} a ${MAX_CANTIDAD}`)
    .min(MIN_CANTIDAD, `La cantidad mínima es ${MIN_CANTIDAD}`)
    .max(MAX_CANTIDAD, `La cantidad máxima es ${MAX_CANTIDAD}`),
  note: z.string().trim().max(200, "La nota admite máximo 200 caracteres").optional()
});

const calcularSchema = z.object({
  items: z
    .array(lineaSchema, "Selecciona al menos un servicio")
    .min(MIN_SERVICIOS, `Selecciona entre ${MIN_SERVICIOS} y ${MAX_SERVICIOS} servicios`)
    .max(MAX_SERVICIOS, `Selecciona entre ${MIN_SERVICIOS} y ${MAX_SERVICIOS} servicios`),
  // Mayúsculas y espacios sobrantes no importan: " prom11 " = "PROM11"
  code: z.string().trim().max(30, "Código de descuento inválido").toUpperCase().optional().default("")
});

module.exports = { calcularSchema, lineaSchema };
