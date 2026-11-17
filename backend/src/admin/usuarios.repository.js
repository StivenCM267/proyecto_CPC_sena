const pool = require("../config/db");

const CAMPOS = `
  u.id_usuario AS id, u.nombres_usuario AS nombre, u.correo_usuario AS correo,
  u.telefono_usuario AS telefono, u.tipo_documento_usuario AS tipoDocumento,
  u.numero_documento_usuario AS numeroDocumento, u.id_rol_usuario AS idRol,
  r.codigo_rol AS rol, u.id_estado_usuario AS idEstado,
  u.id_colegio_usuario AS idColegio, u.id_curso_pertenece_usuario AS idCurso,
  u.fecha_registro_usuario AS fechaRegistro`;

async function listarUsuarios() {
  const [filas] = await pool.query(
    `SELECT ${CAMPOS} FROM usuarios u JOIN roles r ON r.id_rol = u.id_rol_usuario
     ORDER BY u.id_usuario`
  );
  return filas;
}

// Solo lo necesario para mostrar nombres: sin documento, teléfono ni rol
async function listarDirectorio() {
  const [filas] = await pool.query(
    `SELECT id_usuario AS id, nombres_usuario AS nombre, correo_usuario AS correo,
            id_estado_usuario AS idEstado
     FROM usuarios ORDER BY id_usuario`
  );
  return filas;
}

async function obtenerUsuario(id) {
  const [filas] = await pool.execute(
    `SELECT ${CAMPOS} FROM usuarios u JOIN roles r ON r.id_rol = u.id_rol_usuario
     WHERE u.id_usuario = ?`,
    [id]
  );
  return filas[0] || null;
}

async function listarRoles() {
  const [filas] = await pool.query(
    "SELECT id_rol AS id, codigo_rol AS codigo, nombre_rol AS nombre FROM roles ORDER BY id_rol"
  );
  return filas;
}

async function obtenerRol(id) {
  const [filas] = await pool.execute(
    "SELECT id_rol AS id, codigo_rol AS codigo FROM roles WHERE id_rol = ?", [id]
  );
  return filas[0] || null;
}

async function actualizarUsuario(id, d) {
  await pool.execute(
    `UPDATE usuarios
     SET nombres_usuario = ?, correo_usuario = ?, id_rol_usuario = ?,
         id_colegio_usuario = ?, id_curso_pertenece_usuario = ?
     WHERE id_usuario = ?`,
    [d.nombre, d.correo, d.idRol, d.idColegio, d.idCurso, id]
  );
}

module.exports = {
  listarUsuarios,
  listarDirectorio,
  obtenerUsuario,
  listarRoles,
  obtenerRol,
  actualizarUsuario
};
