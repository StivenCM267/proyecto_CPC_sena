const { CATALOGOS } = require("./catalogos.config");
const { puede } = require("../config/permisos");
const repository = require("./catalogos.repository");
const servicios = require("./servicios.service");
const ventasRepository = require("../ventas/ventas.repository");
const contactoRepository = require("../contacto/contacto.repository");

function errorConEstado(mensaje, status) {
  const error = new Error(mensaje);
  error.status = status;
  return error;
}

// Traduce errores de MySQL a mensajes entendibles
function traducirError(seccion, error) {
  if (error.code === "ER_DUP_ENTRY") {
    return errorConEstado(CATALOGOS[seccion].duplicado, 409);
  }
  if (error.code === "ER_NO_REFERENCED_ROW_2") {
    return errorConEstado("Uno de los valores seleccionados no existe", 400);
  }
  return error;
}

// Todas las tablas que el rol puede ver (para armar el modelo del panel).
// Las tablas "referencia" (estados, métodos de pago) las puede leer todo el personal.
async function listarVisibles(rol) {
  const resultado = {};
  for (const [seccion, cfg] of Object.entries(CATALOGOS)) {
    const visible =
      puede(rol, seccion, "ver") || (cfg.referencia && puede(rol, "referencias", "ver"));
    if (visible) resultado[seccion] = await repository.listar(seccion);
  }
  if (puede(rol, "catalogo_items", "ver")) resultado.catalogo_items = await servicios.listar();
  // Cotizaciones, ventas, reservas, abonos y boletas (solo personal con permiso de ver)
  for (const seccion of ["cotizaciones", "detalles_ventas", "ventas", "reservas", "abonos", "boletas"]) {
    if (puede(rol, seccion, "ver")) resultado[seccion] = await ventasRepository.listarTabla(seccion);
  }
  // Mensajes del formulario de contacto y suscriptores (solo lectura)
  if (puede(rol, "mensajes_contacto", "ver")) resultado.mensajes_contacto = await contactoRepository.listarMensajes();
  if (puede(rol, "suscriptores_newsletter", "ver")) resultado.suscriptores_newsletter = await contactoRepository.listarSuscriptores();
  return resultado;
}

// Lo que necesita el sitio público (registro, catálogo): sin autenticación
async function listarPublico() {
  const resultado = {};
  for (const [seccion, cfg] of Object.entries(CATALOGOS)) {
    if (cfg.publico) resultado[seccion] = await repository.listar(seccion);
  }
  // Incluye los inactivos: la simulación de ventas los necesita para mostrar historial
  resultado.catalogo_items = await servicios.listar();
  return resultado;
}

const listar = (seccion) => repository.listar(seccion);

async function crear(seccion, datos) {
  try {
    const id = await repository.insertar(seccion, datos);
    return await repository.obtener(seccion, id);
  } catch (error) {
    throw traducirError(seccion, error);
  }
}

async function editar(seccion, id, datos) {
  if (!(await repository.obtener(seccion, id))) {
    throw errorConEstado(`No se encontró el ${CATALOGOS[seccion].singular}`, 404);
  }
  try {
    await repository.actualizar(seccion, id, datos);
    return await repository.obtener(seccion, id);
  } catch (error) {
    throw traducirError(seccion, error);
  }
}

module.exports = { listarVisibles, listarPublico, listar, crear, editar };
