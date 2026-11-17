const repository = require("../auth/auth.repository");
const { puede } = require("../config/permisos");

// Autoriza según la matriz de config/permisos.js. El rol se consulta en la base
// de datos (no en el token): si le cambian o quitan el rol, el efecto es inmediato.
// Uso: router.post("/", permitir("usuarios", "crear"), controlador)
function permitir(seccion, accion) {
  return async (req, res, next) => {
    try {
      const usuario = await repository.buscarPorId(req.usuarioId);

      if (!usuario || usuario.idEstado !== 1 || !puede(usuario.rol, seccion, accion)) {
        return res.status(403).json({ mensaje: "No tienes permisos para realizar esta acción" });
      }

      req.rol = usuario.rol;
      next();
    } catch (error) {
      next(error);
    }
  };
}

module.exports = permitir;
