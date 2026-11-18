const express = require("express");
const { publico } = require("./catalogos.controller");

const router = express.Router();

// Datos que necesita el sitio público (formulario de registro, catálogo). Sin token.
router.get("/publico", publico);

module.exports = router;
