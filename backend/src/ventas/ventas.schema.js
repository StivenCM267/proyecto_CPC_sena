const { z } = require("zod");
const { lineaSchema } = require("../cotizaciones/cotizaciones.schema");
const { MIN_SERVICIOS, MAX_SERVICIOS, MIN_CANTIDAD, MAX_CANTIDAD } = require("../config/negocio");

const textoFecha = "Selecciona una fecha futura.";
const fechaViaje = z.string(textoFecha).regex(/^\d{4}-\d{2}-\d{2}$/, textoFecha);
const codigo = z.string().trim().max(30, "Código de descuento inválido").toUpperCase().optional().default("");
const items = z.array(lineaSchema).min(MIN_SERVICIOS, "Selecciona al menos un servicio").max(MAX_SERVICIOS, `Máximo ${MAX_SERVICIOS} servicios`);

// Reservar: o se manda una cotización guardada (cotizacionId) o los servicios elegidos.
// Nunca precios ni totales: el servidor los calcula (o usa los congelados de la cotización).
const reservarSchema = z
  .object({
    items: items.optional(),
    code: codigo,
    cotizacionId: z.coerce.number("Cotización inválida").int().positive("Cotización inválida").optional(),
    date: fechaViaje,
    paymentMode: z.enum(["despues", "abono", "total"], "Modo de pago inválido").default("despues"),
    paymentMethod: z.string().trim().max(60).optional()
  })
  .refine((d) => d.items || d.cotizacionId, { message: "Selecciona al menos un servicio", path: ["items"] });

// Guardar cotización: la fecha es opcional (no se exige hasta reservar)
const guardarCotizacionSchema = z.object({
  items,
  code: codigo,
  date: fechaViaje.nullish()
});

const abonoSchema = z.object({
  valor_abono: z.coerce
    .number("El valor del abono es inválido")
    .positive("El valor del abono debe ser mayor que cero")
    .max(9999999999, "El valor del abono es demasiado grande"),
  fecha_abono: z.string().regex(/^\d{4}-\d{2}-\d{2}/, "Fecha inválida").nullish()
});

// Ajustes de una venta por el personal
const campos = {
  id: z.coerce.number("Servicio inválido").int("Servicio inválido").positive("Servicio inválido"),
  quantity: z.coerce
    .number("Cantidad inválida")
    .int(`La cantidad debe ser un número entero de ${MIN_CANTIDAD} a ${MAX_CANTIDAD}`)
    .min(MIN_CANTIDAD, `La cantidad mínima es ${MIN_CANTIDAD}`)
    .max(MAX_CANTIDAD, `La cantidad máxima es ${MAX_CANTIDAD}`),
  price: z.coerce.number("Precio inválido").min(0, "El precio no puede ser negativo").max(9999999999, "Precio demasiado grande"),
  discount: z.coerce.number("Descuento inválido").min(0, "El descuento no puede ser negativo").max(9999999999, "Descuento demasiado grande"),
  note: z.string().trim().max(200, "La nota admite máximo 200 caracteres")
};
const agregarLineaSchema = z.object({
  id: campos.id,
  quantity: campos.quantity,
  price: campos.price.nullish(),
  discount: campos.discount.nullish(),
  note: campos.note.nullish()
});
const editarLineaSchema = z.object({
  id: campos.id.nullish(),
  quantity: campos.quantity.optional(),
  price: campos.price.nullish(),
  discount: campos.discount.nullish(),
  note: campos.note.nullish()
});

const boletaSchema = z.object({
  code: z
    .string("Código inválido")
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{4,40}$/, "El código debe tener de 4 a 40 caracteres: letras, números y guion")
});

const idSchema = z.coerce.number().int().positive();

module.exports = {
  reservarSchema, guardarCotizacionSchema, abonoSchema, agregarLineaSchema, editarLineaSchema, boletaSchema, idSchema
};
