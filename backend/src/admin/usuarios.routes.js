const express = require("express");
const { listar, directorio, crear, editar } = require("./usuarios.controller");
const verificarToken = require("../middlewares/verificarToken");
const permitir = require("../middlewares/permitir");

const router = express.Router();

// Todo exige un JWT válido; cada ruta, además, el permiso de la matriz (config/permisos.js)
router.use(verificarToken);

// Lista mínima (id, nombre, correo) para mostrar compradores: también la ve el empleado
router.get("/directorio", permitir("directorio", "ver"), directorio);

router.get("/", permitir("usuarios", "ver"), listar);
router.post("/", permitir("usuarios", "crear"), crear);
router.patch("/:id", permitir("usuarios", "editar"), editar);

module.exports = router;
