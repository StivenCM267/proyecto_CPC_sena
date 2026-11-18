const express = require("express");
const { existeCatalogo } = require("./catalogos.config");
const { listarTodo, listar, crear, editar } = require("./catalogos.controller");
const servicios = require("./servicios.controller");
const verificarToken = require("../middlewares/verificarToken");
const permitir = require("../middlewares/permitir");

const router = express.Router();

// El nombre de la sección debe estar en la lista blanca (config); si no, 404
function validarSeccion(req, res, next) {
  if (!existeCatalogo(req.params.seccion)) {
    return res.status(404).json({ mensaje: "Sección no encontrada" });
  }
  req.seccion = req.params.seccion;
  next();
}

const seccionDe = (req) => req.params.seccion;

router.use(verificarToken);

// Modelo para el panel: todas las tablas que el rol puede ver
router.get("/", permitir("referencias", "ver"), listarTodo);

// Catálogo de servicios: tiene tablas de detalle por tipo, así que tiene su propio controlador.
// Va ANTES de las rutas genéricas para que /catalogo_items no caiga en /:seccion.
router.get("/catalogo_items", permitir("catalogo_items", "ver"), servicios.listar);
router.post("/catalogo_items", permitir("catalogo_items", "crear"), servicios.crear);
router.patch("/catalogo_items/:id", permitir("catalogo_items", "editar"), servicios.editar);

// CRUD genérico. No hay DELETE: lo que tiene historial se inactiva con un estado.
router.get("/:seccion", validarSeccion, permitir(seccionDe, "ver"), listar);
router.post("/:seccion", validarSeccion, permitir(seccionDe, "crear"), crear);
router.patch("/:seccion/:id", validarSeccion, permitir(seccionDe, "editar"), editar);

module.exports = router;
