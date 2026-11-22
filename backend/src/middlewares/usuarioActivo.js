const repository = require("../auth/auth.repository");

// Va DESPUÉS de verificarToken. Comprueba en la base de datos que el usuario siga activo
// y deja sus datos actuales (rol incluido) en req.usuario.
async function usuarioActivo(req, res, next) {
  try {
    const usuario = await repository.buscarPorId(req.usuarioId);

    if (!usuario || usuario.idEstado !== 1) {
      return res.status(401).json({ mensaje: "Tu sesión ya no es válida. Inicia sesión de nuevo." });
    }

    req.usuario = { id: usuario.id, rol: usuario.rol, idColegio: usuario.idColegio };
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = usuarioActivo;
