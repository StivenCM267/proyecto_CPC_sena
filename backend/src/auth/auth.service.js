const argon2 = require("argon2");
const jwt = require("jsonwebtoken");
const repository = require("./auth.repository");
const { permisosDe } = require("../config/permisos");

const ESTADO_ACTIVO = 1;

function errorConEstado(mensaje, status) {
  const error = new Error(mensaje);
  error.status = status;
  return error;
}

// Hash de relleno: se verifica cuando el correo no existe para que
// el tiempo de respuesta no revele si la cuenta existe o no.
const hashRelleno = argon2.hash("relleno-sin-uso", { type: argon2.argon2id });

// Datos del usuario que se envían al frontend (nunca el hash)
function usuarioPublico(u) {
  return {
    id: u.id,
    nombre: u.nombre,
    correo: u.correo,
    telefono: u.telefono,
    rol: u.rol,
    tipoDocumento: u.tipoDocumento,
    numeroDocumento: u.numeroDocumento,
    idColegio: u.idColegio,
    idCurso: u.idCurso,
    fechaRegistro: u.fechaRegistro,
    // Qué puede hacer en el panel ({} para cliente y estudiante)
    permisos: permisosDe(u.rol)
  };
}

// Registrar: cliente, o estudiante si trae colegio y curso.
// El rol admin NUNCA se asigna desde el registro público.
async function registrar(datos) {
  const existente = await repository.buscarPorCorreo(datos.correo);

  if (existente) {
    throw errorConEstado("El correo ya está registrado", 409);
  }

  const esEstudiante = Boolean(datos.idColegio && datos.idCurso);

  if (esEstudiante && !(await repository.cursoValido(datos.idColegio, datos.idCurso))) {
    throw errorConEstado("El colegio o el curso seleccionado no es válido", 400);
  }

  const codigoRol = esEstudiante ? "estudiante" : "cliente";
  const rol = await repository.obtenerRolPorCodigo(codigoRol);

  if (!rol) {
    throw new Error(`No está configurado el rol ${codigoRol}`);
  }

  const passwordHash = await argon2.hash(datos.password, {
    type: argon2.argon2id
  });

  let id;

  try {
    id = await repository.crearUsuario({
      ...datos,
      passwordHash,
      rolId: rol.id_rol
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      const mensaje = String(error.message).includes("uq_usuarios_documento")
        ? "El documento ya está registrado"
        : "El correo ya está registrado";
      throw errorConEstado(mensaje, 409);
    }
    throw error;
  }

  return usuarioPublico(await repository.buscarPorId(id));
}

// Iniciar sesión
async function iniciarSesion(datos) {
  const usuario = await repository.buscarPorCorreo(datos.correo);

  const credencialesInvalidas = errorConEstado(
    "Correo o contraseña incorrectos",
    401
  );

  if (!usuario) {
    await argon2.verify(await hashRelleno, datos.password);
    throw credencialesInvalidas;
  }

  const passwordCorrecta = await argon2.verify(usuario.passwordHash, datos.password);

  if (!passwordCorrecta || usuario.idEstado !== ESTADO_ACTIVO) {
    throw credencialesInvalidas;
  }

  const token = jwt.sign(
    { rol: usuario.rol },
    process.env.JWT_SECRET,
    {
      subject: String(usuario.id),
      expiresIn: process.env.JWT_EXPIRES_IN || "2h",
      algorithm: "HS256"
    }
  );

  return { token, usuario: usuarioPublico(usuario) };
}

// Consultar el usuario autenticado
async function obtenerUsuarioActual(id) {
  const usuario = await repository.buscarPorId(id);

  if (!usuario || usuario.idEstado !== ESTADO_ACTIVO) {
    throw errorConEstado("Usuario no disponible", 401);
  }

  return usuarioPublico(usuario);
}

// Mi cuenta: teléfono libre; el correo exige la contraseña actual (y no puede estar repetido)
async function actualizarPerfil(id, datos) {
  const usuario = await repository.buscarConHashPorId(id);
  if (!usuario) throw errorConEstado("Usuario no disponible", 401);

  const cambiaCorreo = datos.correo !== undefined && datos.correo !== usuario.correo;

  if (cambiaCorreo) {
    if (!datos.contrasenaActual) {
      throw errorConEstado("Confirma tu contraseña actual para cambiar el correo", 400);
    }
    if (!(await argon2.verify(usuario.passwordHash, datos.contrasenaActual))) {
      throw errorConEstado("La contraseña actual es incorrecta", 400);
    }
    const otro = await repository.buscarPorCorreo(datos.correo);
    if (otro && otro.id !== id) throw errorConEstado("El correo ya está registrado", 409);
  }

  try {
    await repository.actualizarPerfil(id, { correo: cambiaCorreo ? datos.correo : undefined, telefono: datos.telefono });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") throw errorConEstado("El correo ya está registrado", 409);
    throw error;
  }

  return usuarioPublico(await repository.buscarPorId(id));
}

async function cambiarPassword(id, { contrasenaActual, contrasenaNueva }) {
  const usuario = await repository.buscarConHashPorId(id);
  if (!usuario) throw errorConEstado("Usuario no disponible", 401);

  if (!(await argon2.verify(usuario.passwordHash, contrasenaActual))) {
    throw errorConEstado("La contraseña actual es incorrecta", 400);
  }

  await repository.actualizarPassword(id, await argon2.hash(contrasenaNueva, { type: argon2.argon2id }));
}

module.exports = {
  registrar,
  iniciarSesion,
  obtenerUsuarioActual,
  actualizarPerfil,
  cambiarPassword
};
