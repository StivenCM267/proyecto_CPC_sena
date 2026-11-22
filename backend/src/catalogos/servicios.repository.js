const pool = require("../config/db");
const { BASE, SUBTIPOS } = require("./servicios.config");
const { PREFIJO } = require("./servicios.schema");

const id = (n) => `\`${n}\``;
// Alias por tipo: s_plan, s_hotel...
const alias = (tipo) => `s_${tipo.toLowerCase()}`;

function consultaBase() {
  const columnasBase = Object.keys(BASE);
  const select = [
    "i.id_item",
    ...columnasBase.map((c) => `i.${id(c)}`),
    // Misma forma de texto que usa la simulación: "2026-08-06 11:24:16"
    "DATE_FORMAT(i.fecha_creacion_item, '%Y-%m-%d %H:%i:%s') AS fecha_creacion_item"
  ];
  const joins = [];
  for (const [tipo, sub] of Object.entries(SUBTIPOS)) {
    for (const c of Object.keys(sub.campos)) {
      select.push(`${alias(tipo)}.${id(c)} AS ${id(PREFIJO + c)}`);
    }
    joins.push(`LEFT JOIN ${id(sub.tabla)} ${alias(tipo)} ON ${alias(tipo)}.id_item = i.id_item`);
  }
  select.push(
    `(SELECT GROUP_CONCAT(pa.id_actividad ORDER BY pa.orden SEPARATOR ',')
        FROM plan_actividades pa WHERE pa.id_plan = i.id_item) AS ${id(PREFIJO + "ids_actividades_plan")}`
  );
  return `SELECT ${select.join(", ")} FROM catalogo_items i ${joins.join(" ")}`;
}

// Cada servicio solo lleva los campos ext_ de SU tipo (como en la simulación)
function limpiar(fila) {
  const propios = new Set(
    [
      ...Object.keys(SUBTIPOS[fila.tipo_item].campos),
      ...Object.keys(SUBTIPOS[fila.tipo_item].virtuales || {})
    ].map((c) => PREFIJO + c)
  );
  const salida = {};
  for (const [clave, valor] of Object.entries(fila)) {
    if (!clave.startsWith(PREFIJO) || propios.has(clave)) salida[clave] = valor;
  }
  if (fila.tipo_item === "PLAN" && salida[PREFIJO + "ids_actividades_plan"] == null) {
    salida[PREFIJO + "ids_actividades_plan"] = "";
  }
  return salida;
}

async function listar() {
  const [filas] = await pool.query(`${consultaBase()} ORDER BY i.id_item`);
  return filas.map(limpiar);
}

async function obtener(idItem) {
  const [filas] = await pool.execute(`${consultaBase()} WHERE i.id_item = ?`, [idItem]);
  return filas[0] ? limpiar(filas[0]) : null;
}

// Varios servicios a la vez (para cotizar)
async function obtenerPorIds(ids) {
  if (!ids.length) return [];
  const [filas] = await pool.query(`${consultaBase()} WHERE i.id_item IN (?)`, [ids]);
  return filas.map(limpiar);
}

// Tipos de los items indicados (para validar referencias de un plan)
async function tiposDe(ids) {
  if (!ids.length) return new Map();
  const [filas] = await pool.query(
    `SELECT id_item, tipo_item FROM catalogo_items WHERE id_item IN (?)`,
    [ids]
  );
  return new Map(filas.map((f) => [f.id_item, f.tipo_item]));
}

// ---- Escritura (siempre dentro de una transacción) ----
async function conTransaccion(trabajo) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const resultado = await trabajo(conexion);
    await conexion.commit();
    return resultado;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

async function insertarFila(conexion, tabla, datos) {
  const nombres = Object.keys(datos);
  const [r] = await conexion.execute(
    `INSERT INTO ${id(tabla)} (${nombres.map(id).join(", ")}) VALUES (${nombres.map(() => "?").join(", ")})`,
    nombres.map((n) => datos[n] ?? null)
  );
  return r.insertId;
}

async function actualizarFila(conexion, tabla, columnaId, valorId, datos) {
  const nombres = Object.keys(datos);
  if (!nombres.length) return;
  await conexion.execute(
    `UPDATE ${id(tabla)} SET ${nombres.map((n) => `${id(n)} = ?`).join(", ")} WHERE ${id(columnaId)} = ?`,
    [...nombres.map((n) => datos[n] ?? null), valorId]
  );
}

async function reemplazarActividades(conexion, idPlan, ids) {
  await conexion.execute("DELETE FROM plan_actividades WHERE id_plan = ?", [idPlan]);
  for (const [i, idActividad] of ids.entries()) {
    await conexion.execute(
      "INSERT INTO plan_actividades (id_plan, id_actividad, orden) VALUES (?, ?, ?)",
      [idPlan, idActividad, i + 1]
    );
  }
}

module.exports = {
  listar, obtener, obtenerPorIds, tiposDe, conTransaccion, insertarFila, actualizarFila, reemplazarActividades
};
