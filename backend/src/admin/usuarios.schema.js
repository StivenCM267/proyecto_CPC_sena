const { z } = require("zod");

const idSchema = z.coerce.number().int().positive();

const editarSchema = z.object({
  nombre: z.string().trim().min(2, "El nombre es obligatorio").max(150),
  correo: z.email("Correo electrónico inválido").trim().toLowerCase(),
  idRol: z.number("Selecciona un rol").int().positive(),
  // Solo se usan si el rol es estudiante; en otro caso se ignoran
  idColegio: z.number().int().positive().nullish(),
  idCurso: z.number().int().positive().nullish()
});

const crearSchema = editarSchema.extend({
  telefono: z.string().trim().max(20, "Teléfono demasiado largo").optional().default(""),
  tipoDocumento: z.enum(["CC", "TI", "CE", "PA", "RC"], "Tipo de documento inválido"),
  numeroDocumento: z.string().trim()
    .min(4, "Documento demasiado corto")
    .max(20, "Documento demasiado largo")
    .regex(/^[A-Za-z0-9-]+$/, "El documento solo admite letras, números y guiones"),
  password: z.string().min(8, "La contraseña debe tener mínimo 8 caracteres").max(128)
});

module.exports = { idSchema, editarSchema, crearSchema };
