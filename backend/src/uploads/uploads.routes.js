const express = require("express");
const { firma } = require("./uploads.controller");
const verificarToken = require("../middlewares/verificarToken");
const permitir = require("../middlewares/permitir");

const router = express.Router();

router.use(verificarToken);

// Solo quien puede editar el catálogo (imágenes de destinos y servicios) recibe una firma
router.post("/firma", permitir("catalogo_items", "editar"), firma);

module.exports = router;
