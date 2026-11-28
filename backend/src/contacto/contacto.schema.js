const { z } = require("zod");

// Los nombres de campo son los del formulario del sitio (name, email, subject, message)
const contactoSchema = z.object({
  name: z.string("Escribe tu nombre").trim().min(2, "Escribe tu nombre").max(100, "El nombre es demasiado largo"),
  email: z.email("Correo electrónico inválido").trim().toLowerCase().max(150, "Correo demasiado largo"),
  subject: z.string("Selecciona un asunto").trim().min(1, "Selecciona un asunto").max(100, "Asunto demasiado largo"),
  message: z.string("Escribe tu mensaje").trim().min(10, "El mensaje debe tener al menos 10 caracteres").max(2000, "El mensaje admite máximo 2000 caracteres")
});

const newsletterSchema = z.object({
  name: z.string().trim().max(100, "El nombre es demasiado largo").optional().default(""),
  email: z.email("Correo electrónico inválido").trim().toLowerCase().max(150, "Correo demasiado largo")
});

module.exports = { contactoSchema, newsletterSchema };
