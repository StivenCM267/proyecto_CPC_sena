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

module.exports = {
  buscarConHashPorId,
  actualizarPerfil,
  actualizarPassword,
  buscarPorCorreo,
  buscarPorId,
  obtenerRolPorCodigo,
  cursoValido,
  crearUsuario
};
