const express = require("express");
const c = require("./pagos.controller");
const verificarToken = require("../middlewares/verificarToken");
const usuarioActivo = require("../middlewares/usuarioActivo");

const router = express.Router();
const sesion = [verificarToken, usuarioActivo];

// El cliente (dueño de la reserva) paga y confirma; Mercado Pago avisa por su cuenta al webhook (sin sesión)
router.post("/mercadopago/preferencia", ...sesion, c.crearPreferencia);
router.post("/mercadopago/confirmar", ...sesion, c.confirmar);
router.post("/mercadopago/webhook", c.webhook);

module.exports = router;
