const express = require("express");
const c = require("./ventas.controller");
const verificarToken = require("../middlewares/verificarToken");
const usuarioActivo = require("../middlewares/usuarioActivo");
const permitir = require("../middlewares/permitir");

const router = express.Router();
const sesion = [verificarToken, usuarioActivo]; // cualquier usuario con sesión válida y activo

// Cotizaciones guardadas, reservas, portal y boletas: requieren sesión
router.post("/cotizaciones", ...sesion, c.guardarCotizacion);
router.post("/ventas", ...sesion, c.reservar);
router.post("/ventas/:id/cancelar", ...sesion, c.cancelar); // el servicio revisa: dueño o personal
router.get("/portal", ...sesion, c.portal);
router.post("/boletas", ...sesion, c.crearBoleta);

// Panel: abonos y ajustes de una venta (solo personal, según la matriz de permisos)
router.post("/admin/ventas/:id/abonos", verificarToken, permitir("abonos", "crear"), usuarioActivo, c.registrarAbono);
router.post("/admin/ventas/:id/lineas", verificarToken, permitir("ventas", "editar"), usuarioActivo, c.agregarLinea);
router.patch("/admin/ventas/:id/lineas/:idDetalle", verificarToken, permitir("ventas", "editar"), usuarioActivo, c.editarLinea);
router.delete("/admin/ventas/:id/lineas/:idDetalle", verificarToken, permitir("ventas", "editar"), usuarioActivo, c.quitarLinea);

module.exports = router;
