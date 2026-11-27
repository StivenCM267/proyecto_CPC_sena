// Ayudas para las pruebas automáticas del backend.
// Usan una base de datos APARTE (cpc_db_test) que se crea desde cero con database/cpc_auth.sql
// en cada archivo de pruebas: nunca tocan tu base cpc_db.
const path = require("node:path");
const fs = require("node:fs");

process.env.NODE_ENV = "test"; // desactiva el límite de intentos
if (!process.env.VER_ERRORES) console.error = () => {}; // el servidor registra los errores esperados; así la salida queda limpia
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });
const BASE_PRUEBAS = process.env.DB_NAME_TEST || "cpc_db_test";
process.env.DB_NAME = BASE_PRUEBAS;
process.env.JWT_SECRET = "clave-solo-para-pruebas-automaticas-0123456789";

const mysql = require("mysql2/promise");

async function prepararBaseDeDatos() {
  const conexion = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true
  });
  const sql = fs.readFileSync(path.join(__dirname, "..", "database", "cpc_auth.sql"), "utf8").replaceAll("cpc_db", BASE_PRUEBAS);
  await conexion.query(`DROP DATABASE IF EXISTS \`${BASE_PRUEBAS}\``);
  await conexion.query(sql);
  await conexion.end();
}

// Levanta la API en un puerto libre y devuelve utilidades para hablar con ella
async function iniciar() {
  await prepararBaseDeDatos();
  const app = require("../src/app");
  const pool = require("../src/config/db");
  const servidor = await new Promise((listo) => {
    const s = app.listen(0, () => listo(s));
  });
  const base = `http://127.0.0.1:${servidor.address().port}/api`;

  // Devuelve el cuerpo de la respuesta más `http` (el código de estado)
  async function http(metodo, ruta, token, cuerpo) {
    const r = await fetch(base + ruta, {
      method: metodo,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo)
    });
    return { ...(await r.json().catch(() => ({}))), http: r.status };
  }

  async function login(correo, password = "Cpc2026*Demo") {
    const r = await http("POST", "/auth/login", null, { correo, password });
    if (r.http !== 200) throw new Error(`No se pudo iniciar sesión con ${correo}: ${r.mensaje}`);
    return r.token;
  }

  const filas = async (consulta, parametros = []) => (await pool.query(consulta, parametros))[0];
  const escalar = async (consulta, parametros = []) => {
    const [fila] = await filas(consulta, parametros);
    return fila ? Object.values(fila)[0] : undefined;
  };

  async function cerrar() {
    await new Promise((listo) => servidor.close(listo));
    await pool.end();
  }

  return { http, login, filas, escalar, cerrar, base };
}

// Cuentas de prueba (contraseña Cpc2026*Demo): ver database/cpc_auth.sql
const CUENTAS = {
  admin: "diego.pena@example.com",
  empleado: "valentina.rios@example.com",
  cliente: "mariana.cardenas@example.com",
  estudiante: "camila.restrepo@example.com"
};

const hoyColombia = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
const FUTURO = "2027-06-15";

module.exports = { iniciar, CUENTAS, FUTURO, hoyColombia };
