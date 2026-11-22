const express = require("express");
const { calcular } = require("./cotizaciones.controller");

const router = express.Router();

// Público: cotizar no requiere cuenta. El servidor calcula todo con los precios de la base de datos.
router.post("/calcular", calcular);

module.exports = router;
