const { BASE, SUBTIPOS, REFERENCIAS_PLAN } = require("./servicios.config");
const { PREFIJO } = require("./servicios.schema");
const repository = require("./servicios.repository");

function errorConEstado(mensaje, status) {
  const error = new Error(mensaje);
  error.status = status;
  return error;
}

function traducirError(error) {
  if (error.code === "ER_DUP_ENTRY") {
    return errorConEstado("Ya existe un servicio de ese tipo con ese nombre", 409);
  }
  if (error.code === "ER_NO_REFERENCED_ROW_2") {
    return errorConEstado("El destino o un servicio seleccionado no existe", 400);
  }
  return error;
}

// "5, 4" -> [5, 4]  (sin repetidos)
function leerIds(texto) {
  const partes = String(texto ?? "").split(",").map((p) => p.trim()).filter(Boolean);
  if (partes.some((p) => !/^\d+$/.test(p))) {
    throw errorConEstado("Las actividades deben ser IDs numéricos separados por coma (Ej: 5,4)", 400);
  }
  const ids = [...new Set(partes.map(Number))];
  if (ids.length > 20) throw errorConEstado("Un plan no puede tener más de 20 actividades", 400);
  return ids;
}

// Un plan solo referencia hotel, transporte y actividades del tipo correcto
async function validarReferenciasPlan(datos) {
  const pedidos = [];
  for (const [campo, regla] of Object.entries(REFERENCIAS_PLAN)) {
    const valor = datos[PREFIJO + campo];
    if (valor) pedidos.push({ id: valor, tipo: regla.tipo, mensaje: `${regla.etiqueta} debe ser un servicio de tipo ${regla.tipo}` });
  }
  let actividades;
  const texto = datos[PREFIJO + "ids_actividades_plan"];
  if (texto !== undefined) {
    actividades = leerIds(texto);
    for (const idActividad of actividades) {
      pedidos.push({ id: idActividad, tipo: "ACTIVIDAD", mensaje: `El servicio ${idActividad} no es una actividad` });
    }
  }
  const tipos = await repository.tiposDe(pedidos.map((p) => p.id));
  for (const p of pedidos) {
    if (tipos.get(p.id) !== p.tipo) {
      throw errorConEstado(tipos.has(p.id) ? p.mensaje : `El servicio ${p.id} no existe`, 400);
    }
  }
  return actividades;
}

const listar = () => repository.listar();
const obtener = (id) => repository.obtener(id);

// Separa lo que va a la tabla base de lo que va a la de detalle (por tipo)
function dividir(tipo, datos) {
  const base = {};
  const detalle = {};
  for (const clave of Object.keys(BASE)) {
    if (clave !== "tipo_item" && datos[clave] !== undefined) base[clave] = datos[clave];
  }
  for (const clave of Object.keys(SUBTIPOS[tipo].campos)) {
    if (datos[PREFIJO + clave] !== undefined) detalle[clave] = datos[PREFIJO + clave];
  }
  return { base, detalle };
}

async function crear(datos) {
  const tipo = datos.tipo_item;
  const actividades = tipo === "PLAN" ? await validarReferenciasPlan(datos) : undefined;
  const { base, detalle } = dividir(tipo, datos);

  try {
    const idItem = await repository.conTransaccion(async (conexion) => {
      const nuevo = await repository.insertarFila(conexion, "catalogo_items", { tipo_item: tipo, ...base });
      await repository.insertarFila(conexion, SUBTIPOS[tipo].tabla, { id_item: nuevo, ...detalle });
      if (actividades?.length) await repository.reemplazarActividades(conexion, nuevo, actividades);
      return nuevo;
    });
    return await repository.obtener(idItem);
  } catch (error) {
    throw traducirError(error);
  }
}

async function editar(idItem, datos) {
  const actual = await repository.obtener(idItem);
  if (!actual) throw errorConEstado("No se encontró el servicio", 404);

  if (datos.tipo_item && datos.tipo_item !== actual.tipo_item) {
    throw errorConEstado("El tipo de un servicio no se puede cambiar: crea uno nuevo e inactiva este", 400);
  }

  const tipo = actual.tipo_item;
  const actividades = tipo === "PLAN" ? await validarReferenciasPlan(datos) : undefined;
  const { base, detalle } = dividir(tipo, datos);

  try {
    await repository.conTransaccion(async (conexion) => {
      await repository.actualizarFila(conexion, "catalogo_items", "id_item", idItem, base);
      await repository.actualizarFila(conexion, SUBTIPOS[tipo].tabla, "id_item", idItem, detalle);
      if (actividades !== undefined) await repository.reemplazarActividades(conexion, idItem, actividades);
    });
    return await repository.obtener(idItem);
  } catch (error) {
    throw traducirError(error);
  }
}

module.exports = { listar, obtener, crear, editar };
