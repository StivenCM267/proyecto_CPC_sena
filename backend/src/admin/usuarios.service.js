const argon2 = require("argon2");
const authRepository = require("../auth/auth.repository");
const repository = require("./usuarios.repository");

function errorConEstado(mensaje, status) {
  const error = new Error(mensaje);
  error.status = status;
  return error;
}

async function listar() {
  return {
    usuarios: await repository.listarUsuarios(),
    roles: await repository.listarRoles()
  };
}

async function directorio() {
  return { usuarios: await repository.listarDirectorio() };
}

async function obtenerRolValido(idRol) {
  const rol = await repository.obtenerRol(idRol);
  if (!rol) throw errorConEstado("El rol seleccionado no existe", 400);
  return rol;
}

// Solo el rol estudiante lleva colegio y curso; para los demás roles se borran.
async function resolverColegioCurso(rol, idColegio, idCurso) {
  if (rol.codigo !== "estudiante") return { idColegio: null, idCurso: null };

  if (!idColegio || !idCurso) {
    throw errorConEstado("Un estudiante necesita colegio y curso", 400);
  }
  if (!(await authRepository.cursoValido(idColegio, idCurso))) {
    throw errorConEstado("El colegio o el curso seleccionado no es válido", 400);
  }
  return { idColegio, idCurso };
}

function errorDuplicado(error) {
  if (error.code !== "ER_DUP_ENTRY") return error;
  return errorConEstado(
    String(error.message).includes("uq_usuarios_documento")
      ? "El documento ya está registrado"
      : "El correo ya está registrado",
    409
  );
}

async function editar(idAdmin, id, datos) {
  const actual = await repository.obtenerUsuario(id);
  if (!actual) throw errorConEstado("Usuario no encontrado", 404);

  const rol = await obtenerRolValido(datos.idRol);

  // Evita que un admin se quite el acceso a sí mismo (siempre queda al menos uno)
  if (String(id) === String(idAdmin) && rol.codigo !== actual.rol) {
    throw errorConEstado("No puedes cambiar tu propio rol", 400);
  }

  const { idColegio, idCurso } = await resolverColegioCurso(rol, datos.idColegio, datos.idCurso);

  const otro = await authRepository.buscarPorCorreo(datos.correo);
  if (otro && otro.id !== actual.id) {
    throw errorConEstado("El correo ya está registrado", 409);
  }

  try {
    await repository.actualizarUsuario(id, {
      nombre: datos.nombre,
      correo: datos.correo,
      idRol: rol.id,
      idColegio,
      idCurso
    });
  } catch (error) {
    throw errorDuplicado(error);
  }

  return repository.obtenerUsuario(id);
}

async function crear(datos) {
  const rol = await obtenerRolValido(datos.idRol);
  const { idColegio, idCurso } = await resolverColegioCurso(rol, datos.idColegio, datos.idCurso);

  if (await authRepository.buscarPorCorreo(datos.correo)) {
    throw errorConEstado("El correo ya está registrado", 409);
  }

  const passwordHash = await argon2.hash(datos.password, { type: argon2.argon2id });

  try {
    const id = await authRepository.crearUsuario({
      nombre: datos.nombre,
      correo: datos.correo,
      passwordHash,
      telefono: datos.telefono,
      tipoDocumento: datos.tipoDocumento,
      numeroDocumento: datos.numeroDocumento,
      rolId: rol.id,
      idColegio,
      idCurso
    });
    return repository.obtenerUsuario(id);
  } catch (error) {
    throw errorDuplicado(error);
  }
}

module.exports = { listar, directorio, editar, crear };
