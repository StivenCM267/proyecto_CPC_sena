const rateLimit = require("express-rate-limit");

// Límite de intentos por dirección IP (frena la fuerza bruta y el spam).
// Se desactiva en las pruebas automáticas (NODE_ENV=test) o con RATE_LIMIT=off.
// Detrás de un proxy en producción, define TRUST_PROXY=true para leer la IP real.
const desactivado = () => process.env.NODE_ENV === "test" || process.env.RATE_LIMIT === "off";

function limitador({ minutos, maximo, mensaje, contarSoloFallos = false }) {
  return rateLimit({
    windowMs: minutos * 60 * 1000,
    limit: maximo,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests: contarSoloFallos, // en el login solo cuentan los intentos fallidos
    skip: desactivado,
    message: { mensaje }
  });
}

module.exports = {
  limitarLogin: limitador({
    minutos: 15, maximo: 5, contarSoloFallos: true,
    mensaje: "Demasiados intentos fallidos. Espera 15 minutos e inténtalo de nuevo."
  }),
  limitarRegistro: limitador({
    minutos: 60, maximo: 10,
    mensaje: "Demasiados registros desde esta conexión. Inténtalo más tarde."
  }),
  limitarCuenta: limitador({
    minutos: 15, maximo: 20, contarSoloFallos: true,
    mensaje: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo."
  }),
  // Recuperar contraseña: cuentan TODAS las solicitudes (así nadie usa el formulario para llenar un buzón de correos)
  limitarRecuperacion: limitador({
    minutos: 15, maximo: 5,
    mensaje: "Demasiadas solicitudes de recuperación. Espera unos minutos e inténtalo de nuevo."
  }),
  limitarRestablecer: limitador({
    minutos: 15, maximo: 10,
    mensaje: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo."
  }),
  limitarFormularios: limitador({
    minutos: 10, maximo: 5,
    mensaje: "Enviaste varios mensajes seguidos. Espera unos minutos."
  }),
  // Chat de Leo: cada mensaje puede consumir cuota de la IA gratuita, por eso se limita por IP
  limitarLeo: limitador({
    minutos: 5, maximo: 30,
    mensaje: "Estás escribiendo muy rápido 😅. Espera unos minutos y seguimos conversando."
  })
};
