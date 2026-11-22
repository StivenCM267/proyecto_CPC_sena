const pool = require("../config/db");

// Solo los códigos activos sirven para descontar
async function buscarActivo(codigo) {
  const [filas] = await pool.execute(
    `SELECT codigo, porcentaje_descuento
     FROM codigos_descuento
     WHERE codigo = ? AND estado_codigo = 'activo'`,
    [codigo]
  );
  return filas[0] || null;
}

module.exports = { buscarActivo };
