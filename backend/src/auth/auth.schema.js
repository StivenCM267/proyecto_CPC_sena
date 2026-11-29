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

// Mi cuenta: cambiar correo o teléfono. Cambiar el correo exige confirmar la contraseña actual.
const perfilSchema = z.object({
  correo: z.email("Correo electrónico inválido").trim().toLowerCase().optional(),
  telefono: z.string().trim().max(20, "Teléfono demasiado largo").optional(),
  contrasenaActual: z.string().max(128).optional()
}).refine((d) => d.correo !== undefined || d.telefono !== undefined, { message: "No hay datos para actualizar" });

const passwordSchema = z.object({
  contrasenaActual: z.string("Escribe tu contraseña actual").min(1, "Escribe tu contraseña actual").max(128),
  contrasenaNueva: z.string("Escribe la contraseña nueva").min(8, "La contraseña nueva debe tener mínimo 8 caracteres").max(128)
}).refine((d) => d.contrasenaActual !== d.contrasenaNueva, {
  message: "La contraseña nueva debe ser diferente a la actual",
  path: ["contrasenaNueva"]
});

const olvidePasswordSchema = z.object({
  correo: z.email("Correo electrónico inválido").trim().toLowerCase()
});

// El token que llega en el enlace del correo son 64 caracteres hexadecimales
const restablecerSchema = z.object({
  token: z.string("El enlace no es válido").regex(/^[a-f0-9]{64}$/, "El enlace no es válido o ya venció"),
  contrasenaNueva: z.string("Escribe la contraseña nueva").min(8, "La contraseña nueva debe tener mínimo 8 caracteres").max(128)
});

module.exports = { registroSchema, loginSchema, perfilSchema, passwordSchema, olvidePasswordSchema, restablecerSchema };
