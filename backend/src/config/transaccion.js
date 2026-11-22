const pool = require("./db");

const INTENTOS = 3;

// Ejecuta `trabajo(conexion)` como una transacción: si algo falla, no se guarda NADA (ROLLBACK).
// Si MySQL detecta un "deadlock" (dos transacciones esperándose entre sí), una de las dos se
// repite sola: es normal cuando varias personas reservan lo mismo a la vez.
async function conTransaccion(trabajo) {
  for (let intento = 1; ; intento++) {
    const conexion = await pool.getConnection();
    try {
      await conexion.beginTransaction();
      const resultado = await trabajo(conexion);
      await conexion.commit();
      return resultado;
    } catch (error) {
      await conexion.rollback();
      if (error.code === "ER_LOCK_DEADLOCK" && intento < INTENTOS) continue;
      throw error;
    } finally {
      conexion.release();
    }
  }
}

module.exports = { conTransaccion };
