const { z } = require("zod");

const TIPOS_DOCUMENTO = ["CC", "TI", "CE", "PA", "RC"];

const registroSchema = z.object({
  nombre: z.string().trim().min(2, "El nombre es obligatorio").max(150),
  correo: z.email("Correo electrónico inválido").trim().toLowerCase(),
  // En el formulario del CPC el teléfono es opcional
  telefono: z.string().trim().max(20, "Teléfono demasiado largo").optional().default(""),
  tipoDocumento: z.enum(TIPOS_DOCUMENTO, "Tipo de documento inválido"),
  numeroDocumento: z.string().trim()
    .min(4, "Documento demasiado corto")
    .max(20, "Documento demasiado largo")
    .regex(/^[A-Za-z0-9-]+$/, "El documento solo admite letras, números y guiones"),
  password: z.string().min(8, "La contraseña debe tener mínimo 8 caracteres").max(128),
  // Opcionales: si vienen, el usuario se registra como estudiante
  idColegio: z.number().int().positive().nullish(),
  idCurso: z.number().int().positive().nullish()
}).refine((d) => Boolean(d.idColegio) === Boolean(d.idCurso), {
  message: "Debes indicar el colegio y el curso juntos",
  path: ["idCurso"]
});

const loginSchema = z.object({
  correo: z.email("Correo electrónico inválido").trim().toLowerCase(),
  password: z.string().min(1, "La contraseña es obligatoria").max(128)
});

module.exports = { registroSchema, loginSchema };
