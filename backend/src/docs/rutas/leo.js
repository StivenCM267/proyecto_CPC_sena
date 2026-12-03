// Leo, el asistente virtual (mascota) de CPC.
const { ref, respuesta, cuerpo, ok } = require("../ayudas");

module.exports = () => ({
  "/leo": {
    post: {
      tags: ["Asistente Leo"], summary: "Preguntarle algo a Leo (chat)", operationId: "leoPreguntar", security: [],
      description:
        "**Leo** es el asistente virtual de CPC. Es **público** (no pide cuenta) y responde en este orden:\n\n" +
        "1. **Reglas fijas** (`origen: \"reglas:<intención>\"`): saludo, precios, cotizaciones, cupos, reservas, pagos, IVA, descuentos, contacto... " +
        "Los precios y los cupos **salen de la base de datos**, no de memoria, y las cotizaciones usan el mismo cálculo que el cotizador (IVA incluido).\n" +
        "2. **IA gratuita** (`origen: \"ia\"`): solo si ninguna regla aplicó y la IA está configurada en el `.env` (`LEO_IA_*`). Tiene instrucciones para no inventar precios ni políticas.\n" +
        "3. **Respaldo** (`origen: \"respaldo\"`): un mensaje amable que ofrece hablar con una persona. Si la IA falla, Leo nunca se cae.\n\n" +
        "Para que entienda seguimientos como “¿y para 3 personas?” se manda el `historial` con los últimos mensajes (máximo 8).\n\n" +
        "**Límite:** cada mensaje puede consumir cuota de la IA gratuita, por eso hay un tope de mensajes por IP en un lapso corto (`429`).\n\n" +
        "Las `acciones` son botones que el sitio muestra debajo de la respuesta: llevan a una página interna (`ruta`) o a un enlace permitido (`url`).",
      requestBody: cuerpo(ref("PreguntaLeo"), { mensaje: "¿Cuánto cuesta Cartagena Histórica?", historial: [] }),
      responses: {
        200: ok("Respuesta de Leo", ref("RespuestaLeo"), {
          respuesta: "Hola 👋 Soy Leo, el asistente de CPC. Puedo ayudarte con destinos, planes, precios, cotizaciones, reservas y pagos.",
          acciones: [{ etiqueta: "🗺️ Ver planes", ruta: "/catalogo" }, { etiqueta: "📬 Contacto", ruta: "/#contacto" }],
          animo: "saludando", origen: "reglas:saludo"
        }),
        400: respuesta("Invalido"), 429: respuesta("DemasiadosIntentos"), 500: respuesta("ErrorServidor")
      }
    }
  }
});
