const pool = require("../config/db");
const { CATALOGOS } = require("./catalogos.config");

// Los identificadores (tabla/columnas) salen SOLO de catalogos.config.js;
// los valores siempre viajan como parámetros (?).
const id = (nombre) => `\`${nombre}\``;
const columnas = (cfg) => [cfg.pk, ...Object.keys(cfg.campos)].map(id).join(", ");

async function listar(seccion) {
  const cfg = CATALOGOS[seccion];
  const [filas] = await pool.query(
    `SELECT ${columnas(cfg)} FROM ${id(cfg.tabla)} ORDER BY ${id(cfg.pk)}`
  );
  return filas;
}

async function obtener(seccion, idRegistro) {
  const cfg = CATALOGOS[seccion];
  const [filas] = await pool.execute(
    `SELECT ${columnas(cfg)} FROM ${id(cfg.tabla)} WHERE ${id(cfg.pk)} = ?`,
    [idRegistro]
  );
  return filas[0] || null;
}

async function insertar(seccion, datos) {
  const cfg = CATALOGOS[seccion];
  const nombres = Object.keys(datos).filter((n) => Object.hasOwn(cfg.campos, n));
  const [resultado] = await pool.execute(
    `INSERT INTO ${id(cfg.tabla)} (${nombres.map(id).join(", ")})
     VALUES (${nombres.map(() => "?").join(", ")})`,
    nombres.map((n) => datos[n] ?? null)
  );
  return resultado.insertId;
}

async function actualizar(seccion, idRegistro, datos) {
  const cfg = CATALOGOS[seccion];
  const nombres = Object.keys(datos).filter(
    (n) => Object.hasOwn(cfg.campos, n) && datos[n] !== undefined
  );
  await pool.execute(
    `UPDATE ${id(cfg.tabla)} SET ${nombres.map((n) => `${id(n)} = ?`).join(", ")}
     WHERE ${id(cfg.pk)} = ?`,
    [...nombres.map((n) => datos[n] ?? null), idRegistro]
  );
}

module.exports = { listar, obtener, insertar, actualizar };
