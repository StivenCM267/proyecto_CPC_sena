// Constantes de las reglas de negocio (ver docs/REGLAS_DE_NEGOCIO.md).
// Si una regla cambia, se cambia aquí y en ningún otro lugar.
module.exports = {
  IVA: 0.05, // 5 % sobre (subtotal - descuento)
  MIN_SERVICIOS: 1, // por cotización
  MAX_SERVICIOS: 50,
  MIN_CANTIDAD: 1, // por servicio
  MAX_CANTIDAD: 999
};
