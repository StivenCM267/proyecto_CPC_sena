const { firmarSubida } = require("../config/cloudinary");

// El panel pide una firma antes de cada subida; con ella sube la imagen directo a Cloudinary
function firma(req, res) {
  const datos = firmarSubida();
  if (!datos) {
    return res.status(503).json({
      mensaje: "La subida de imágenes no está configurada (faltan las variables CLOUDINARY_* en el backend)"
    });
  }
  return res.status(200).json(datos);
}

module.exports = { firma };
