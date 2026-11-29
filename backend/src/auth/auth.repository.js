const pool = require("../config/db");

const CAMPOS_USUARIO = `
  u.id_usuario AS id, u.nombres_usuario AS nombre, u.correo_usuario AS correo,
  u.telefono_usuario AS telefono, u.tipo_documento_usuario AS tipoDocumento,
  u.numero_documento_usuario AS numeroDocumento, u.id_colegio_usuario AS idColegio,
  u.id_curso_pertenece_usuario AS idCurso, u.fecha_registro_usuario AS fechaRegistro,
  u.id_estado_usuario AS idEstado, r.codigo_rol AS rol`;

async function buscarPorCorreo(correo) {
  const [filas] = await pool.execute(
    `SELECT ${CAMPOS_USUARIO}, u.contrasena_usuario AS passwordHash
     FROM usuarios u
     JOIN roles r ON r.id_rol = u.id_rol_usuario
     WHERE u.correo_usuario = ?`,
    [correo]
  );
  return filas[0] || null;
}

async function buscarPorId(id) {
  const [filas] = await pool.execute(
    `SELECT ${CAMPOS_USUARIO}
     FROM usuarios u
     JOIN roles r ON r.id_rol = u.id_rol_usuario
     WHERE u.id_usuario = ?`,
    [id]
  );
  return filas[0] || null;
}

async function obtenerRolPorCodigo(codigo) {
  const [filas] = await pool.execute(
    "SELECT id_rol FROM roles WHERE codigo_rol = ?", [codigo]
  );
  return filas[0] || null;
}

// Un curso solo es válido si pertenece al colegio indicado y el colegio está activo
async function cursoValido(idColegio, idCurso) {
  const [filas] = await pool.execute(
    `SELECT c.id_curso
     FROM curso c
     JOIN colegios co ON co.id_colegio = c.id_colegio_curso
     WHERE c.id_curso = ? AND co.id_colegio = ? AND co.id_estado_colegio = 1`,
    [idCurso, idColegio]
  );
  return filas.length > 0;
}

async function crearUsuario(datos) {
  const [resultado] = await pool.execute(
    `INSERT INTO usuarios
       (nombres_usuario, correo_usuario, contrasena_usuario, telefono_usuario,
        tipo_documento_usuario, numero_documento_usuario, id_rol_usuario,
        id_colegio_usuario, id_curso_pertenece_usuario)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      datos.nombre, datos.correo, datos.passwordHash, datos.telefono || null,
      datos.tipoDocumento, datos.numeroDocumento, datos.rolId,
      datos.idColegio || null, datos.idCurso || null
    ]
  );
  return resultado.insertId;
}

async function buscarConHashPorId(id) {
  const [filas] = await pool.execute(
    `SELECT ${CAMPOS_USUARIO}, u.contrasena_usuario AS passwordHash
     FROM usuarios u JOIN roles r ON r.id_rol = u.id_rol_usuario
     WHERE u.id_usuario = ?`,
    [id]
  );
  return filas[0] || null;
}

async function actualizarPerfil(id, { correo, telefono }) {
  const campos = [];
  const valores = [];
  if (correo !== undefined) { campos.push("correo_usuario = ?"); valores.push(correo); }
  if (telefono !== undefined) { campos.push("telefono_usuario = ?"); valores.push(telefono || null); }
  await pool.execute(`UPDATE usuarios SET ${campos.join(", ")} WHERE id_usuario = ?`, [...valores, id]);
}

async function actualizarPassword(id, passwordHash) {
  await pool.execute("UPDATE usuarios SET contrasena_usuario = ? WHERE id_usuario = ?", [passwordHash, id]);
}

// ---------- Recuperación de contraseña ----------
// Las fechas se calculan con el reloj de MySQL (NOW()) para no depender de la zona horaria de Node.
async function hayRecuperacionReciente(idUsuario, segundos) {
  const [filas] = await pool.execute(
    `SELECT 1 FROM recuperaciones_password
     WHERE id_usuario_recuperacion = ? AND fecha_recuperacion > DATE_SUB(NOW(), INTERVAL ? SECOND) LIMIT 1`,
    [idUsuario, segundos]
  );
  return filas.length > 0;
}

async function crearRecuperacion(idUsuario, tokenHash, minutos) {
  await pool.execute(
    `INSERT INTO recuperaciones_password (id_usuario_recuperacion, token_hash_recuperacion, expira_recuperacion)
     VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))`,
    [idUsuario, tokenHash, minutos]
  );
}

async function eliminarRecuperacion(tokenHash) {
  await pool.execute("DELETE FROM recuperaciones_password WHERE token_hash_recuperacion = ?", [tokenHash]);
}

// Marca el enlace como usado SOLO si sigue vigente y sin usar (si dos personas lo usan a la vez, gana una).
// Devuelve el id del usuario dueño del enlace, o null si no sirve.
async function consumirRecuperacion(conexion, tokenHash) {
  const [filas] = await conexion.execute(
    `SELECT id_recuperacion, id_usuario_recuperacion FROM recuperaciones_password
     WHERE token_hash_recuperacion = ? AND usada_recuperacion = 0 AND expira_recuperacion > NOW()
     FOR UPDATE`,
    [tokenHash]
  );
  if (!filas[0]) return null;
  await conexion.execute("UPDATE recuperaciones_password SET usada_recuperacion = 1 WHERE id_recuperacion = ?", [filas[0].id_recuperacion]);
  return filas[0].id_usuario_recuperacion;
}

// Al cambiar la contraseña, cualquier otro enlace pendiente de esa cuenta deja de servir
async function invalidarRecuperaciones(conexion, idUsuario) {
  await conexion.execute(
    "UPDATE recuperaciones_password SET usada_recuperacion = 1 WHERE id_usuario_recuperacion = ? AND usada_recuperacion = 0",
    [idUsuario]
  );
  // Limpieza: se borran los enlaces viejos (más de 1 día) para que la tabla no crezca sin fin
  await conexion.execute("DELETE FROM recuperaciones_password WHERE fecha_recuperacion < DATE_SUB(NOW(), INTERVAL 1 DAY)");
}

async function actualizarPasswordConConexion(conexion, id, passwordHash) {
  await conexion.execute("UPDATE usuarios SET contrasena_usuario = ? WHERE id_usuario = ?", [passwordHash, id]);
}

module.exports = {
  hayRecuperacionReciente,
  crearRecuperacion,
  eliminarRecuperacion,
  consumirRecuperacion,
  invalidarRecuperaciones,
  actualizarPasswordConConexion,
  buscarConHashPorId,
  actualizarPerfil,
  actualizarPassword,
  buscarPorCorreo,
  buscarPorId,
  obtenerRolPorCodigo,
  cursoValido,
  crearUsuario
};
