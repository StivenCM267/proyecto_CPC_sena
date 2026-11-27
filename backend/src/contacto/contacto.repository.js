const pool = require("../config/db");

async function insertarMensaje(m) {
  await pool.execute(
    "INSERT INTO mensajes_contacto (nombre_mensaje, correo_mensaje, asunto_mensaje, texto_mensaje) VALUES (?, ?, ?, ?)",
    [m.name, m.email, m.subject, m.message]
  );
}

// Si el correo ya estaba suscrito no se duplica (y no se avisa: no se revela quién está suscrito)
async function insertarSuscriptor(s) {
  await pool.execute(
    `INSERT INTO suscriptores_newsletter (nombre_suscriptor, correo_suscriptor) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE id_suscriptor = id_suscriptor`,
    [s.name || null, s.email]
  );
}

// Para el panel (solo lectura)
async function listarMensajes() {
  const [filas] = await pool.query(
    `SELECT id_mensaje, nombre_mensaje, correo_mensaje, asunto_mensaje, texto_mensaje,
            DATE_FORMAT(fecha_mensaje, '%Y-%m-%d %H:%i:%s') AS fecha_mensaje
     FROM mensajes_contacto ORDER BY id_mensaje DESC`
  );
  return filas;
}

async function listarSuscriptores() {
  const [filas] = await pool.query(
    `SELECT id_suscriptor, nombre_suscriptor, correo_suscriptor,
            DATE_FORMAT(fecha_suscripcion, '%Y-%m-%d %H:%i:%s') AS fecha_suscripcion
     FROM suscriptores_newsletter ORDER BY id_suscriptor DESC`
  );
  return filas;
}

module.exports = { insertarMensaje, insertarSuscriptor, listarMensajes, listarSuscriptores };
