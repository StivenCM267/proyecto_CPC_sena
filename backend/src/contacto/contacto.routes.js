const express = require("express");
const { contacto, newsletter } = require("./contacto.controller");
const { limitarFormularios } = require("../middlewares/limitador");

const router = express.Router();

// Públicos (no piden cuenta), pero con límite de envíos por IP para frenar el spam
router.post("/contacto", limitarFormularios, contacto);
router.post("/newsletter", limitarFormularios, newsletter);

module.exports = router;
