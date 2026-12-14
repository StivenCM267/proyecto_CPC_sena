const { z } = require("zod");

// Crear el enlace de pago. Nunca se manda el monto: el servidor lo calcula desde la venta.
const preferenciaSchema = z.object({
  ventaId: z.coerce.number("Reserva inválida").int("Reserva inválida").positive("Reserva inválida"),
  modo: z.enum(["abono", "saldo"], "Modo de pago inválido").optional()
});

// Confirmar un pago al volver de Mercado Pago (payment_id llega en la URL de retorno)
const confirmarSchema = z.object({
  paymentId: z.string("Pago inválido").trim().regex(/^\d{3,20}$/, "Identificador de pago inválido")
});

module.exports = { preferenciaSchema, confirmarSchema };
