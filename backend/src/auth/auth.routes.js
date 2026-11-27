const express = require("express");
const { registro, login, obtenerPerfil, editarPerfil, cambiarPassword } = require("./auth.controller");
const { limitarLogin, limitarRegistro, limitarCuenta } = require("../middlewares/limitador");
const verificarToken = require("../middlewares/verificarToken");

const router = express.Router();

router.post("/registro", limitarRegistro, registro);
router.post("/login", limitarLogin, login);

// Ruta protegida: requiere un JWT válido
router.get("/me", verificarToken, obtenerPerfil);

// Mi cuenta (con límite de intentos fallidos: piden la contraseña actual)
router.patch("/me", verificarToken, limitarCuenta, editarPerfil);
router.patch("/password", verificarToken, limitarCuenta, cambiarPassword);

module.exports = router;
