const nodemailer = require("nodemailer");

// Envío de correos por SMTP (Gmail). Las credenciales viven SOLO en el archivo .env (nunca en el código).
//  - Con MAIL_USER y MAIL_PASS configurados: se envía el correo de verdad.
//  - Sin credenciales y fuera de producción: el correo se muestra en la consola del backend
//    (así puedes probar la recuperación y copiar el enlace sin configurar Gmail).
//  - En las pruebas automáticas (NODE_ENV=test): se guarda en `bandejaPruebas` y no sale a ninguna parte.
const bandejaPruebas = [];
const ERRORES_DE_CONEXION = new Set(["ECONNECTION", "ETIMEDOUT", "ESOCKET", "ECONNRESET"]);
let transporte = null;

function configurado() {
  return Boolean(process.env.MAIL_USER && process.env.MAIL_PASS);
}

function obtenerTransporte() {
  if (!transporte) {
    const puerto = Number(process.env.MAIL_PORT) || 465;
    transporte = nodemailer.createTransport({
      host: process.env.MAIL_HOST || "smtp.gmail.com",
      port: puerto,
      secure: puerto === 465, // 465 = SSL directo; 587 = STARTTLS
      auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
      // Si la red no responde, falla pronto en vez de dejar la conexión colgada
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 30000
    });
  }
  return transporte;
}

async function enviarCorreo({ para, asunto, html, texto }) {
  if (process.env.NODE_ENV === "test") {
    bandejaPruebas.push({ para, asunto, html, texto });
    return;
  }
  if (!configurado()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("El correo no está configurado (faltan MAIL_USER y MAIL_PASS)");
    }
    console.log(`\n[correo simulado] Para: ${para}\nAsunto: ${asunto}\n${texto}\n`);
    return;
  }
  const mensaje = { from: process.env.MAIL_FROM || process.env.MAIL_USER, to: para, subject: asunto, text: texto, html };
  // Gmail, un antivirus o la red pueden cortar una conexión suelta ("Connection closed unexpectedly").
  // Es pasajero: se reintenta una vez con una conexión nueva antes de rendirse.
  try {
    await obtenerTransporte().sendMail(mensaje);
  } catch (primerError) {
    if (!ERRORES_DE_CONEXION.has(primerError.code)) throw primerError;
    await new Promise((listo) => setTimeout(listo, 1500));
    await obtenerTransporte().sendMail(mensaje);
  }
}

module.exports = { enviarCorreo, bandejaPruebas };
