const express = require("express");
const { limitarLeo } = require("../middlewares/limitador");
const controller = require("./leo.controller");

const router = express.Router();

// Pública (no pide cuenta), pero con límite de mensajes por IP para cuidar la cuota gratuita de la IA
router.post("/", limitarLeo, controller.preguntar);

module.exports = router;
