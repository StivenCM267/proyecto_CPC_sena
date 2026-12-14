// Subida de imágenes a Cloudinary con FIRMA DEL SERVIDOR.
// El navegador sube el archivo directo a Cloudinary (no pasa por esta API, así no hay límite de 10 kb
// ni archivos en el servidor), pero solo puede hacerlo con una firma que este backend entrega a quien
// tiene permiso. El API_SECRET nunca sale de aquí.
const crypto = require("node:crypto");

const FORMATOS = "jpg,jpeg,png,webp";
const MAX_MB = 5;

function configuracion() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) return null;
  return {
    cloudName: CLOUDINARY_CLOUD_NAME,
    apiKey: CLOUDINARY_API_KEY,
    apiSecret: CLOUDINARY_API_SECRET,
    carpeta: process.env.CLOUDINARY_FOLDER || "cpc"
  };
}

// Cloudinary firma: parámetros ordenados alfabéticamente (clave=valor, unidos con &) + API secret, en SHA-1
function firmar(parametros, apiSecret) {
  const texto = Object.keys(parametros)
    .sort()
    .map((k) => `${k}=${parametros[k]}`)
    .join("&");
  return crypto.createHash("sha1").update(texto + apiSecret).digest("hex");
}

// Devuelve lo que el navegador necesita para subir UNA imagen, o null si Cloudinary no está configurado
function firmarSubida(ahora = Date.now()) {
  const c = configuracion();
  if (!c) return null;
  const parametros = {
    allowed_formats: FORMATOS,
    folder: c.carpeta,
    timestamp: Math.floor(ahora / 1000)
  };
  return {
    cloudName: c.cloudName,
    apiKey: c.apiKey,
    timestamp: parametros.timestamp,
    folder: parametros.folder,
    allowedFormats: parametros.allowed_formats,
    maxMb: MAX_MB,
    signature: firmar(parametros, c.apiSecret),
    uploadUrl: `https://api.cloudinary.com/v1_1/${c.cloudName}/image/upload`
  };
}

module.exports = { firmarSubida, firmar, FORMATOS, MAX_MB };
