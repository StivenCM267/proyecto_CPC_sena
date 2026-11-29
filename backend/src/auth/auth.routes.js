const express = require("express");
const { registro, login, obtenerPerfil, editarPerfil, cambiarPassword, olvidePassword, restablecerPassword } = require("./auth.controller");
const { limitarLogin, limitarRegistro, limitarCuenta, limitarRecuperacion, limitarRestablecer } = require("../middlewares/limitador");
const verificarToken = require("../middlewares/verificarToken");

const router = express.Router();

router.post("/registro", limitarRegistro, registro);
router.post("/login", limitarLogin, login);

// Recuperar contraseña por correo (públicas: el usuario no puede iniciar sesión)
router.post("/olvide-password", limitarRecuperacion, olvidePassword);
router.post("/restablecer-password", limitarRestablecer, restablecerPassword);

// Ruta protegida: requiere un JWT válido
router.get("/me", verificarToken, obtenerPerfil);

// Mi cuenta (con límite de intentos fallidos: piden la contraseña actual)
router.patch("/me", verificarToken, limitarCuenta, editarPerfil);
router.patch("/password", verificarToken, limitarCuenta, cambiarPassword);

module.exports = router;
