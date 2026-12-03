const { z } = require("zod");

const turno = z.object({
  rol: z.enum(["usuario", "bot"]),
  texto: z.string().max(800)
});

const preguntaSchema = z.object({
  mensaje: z.string("Escribe tu pregunta").trim().min(1, "Escribe tu pregunta").max(300, "Tu mensaje es muy largo (máximo 300 caracteres)"),
  // Los últimos mensajes de la conversación, para que Leo entienda "¿y para 3 personas?"
  historial: z.array(turno).max(8, "Historial demasiado largo").optional().default([])
});

module.exports = { preguntaSchema };
