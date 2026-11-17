import { localSimulation } from './simulation.js';
import {
  iniciarSesionAPI, registrarClienteAPI, obtenerPerfilAPI,
  leerSesion, guardarSesion, borrarSesion, sesionExpirada, aUsuarioCPC
} from './authService.js';
import {
  listarUsuariosAPI, listarDirectorioAPI, crearUsuarioAPI, editarUsuarioAPI,
  aFilaUsuario, aFilaDirectorio, aFilaRol, aCuerpoUsuario
} from './adminUsuariosService.js';

// REAL (backend + MySQL + JWT en sessionStorage): login, registro, sesión y usuarios del panel admin.
// Todo lo demás (catálogo, reservas, resto del panel...) sigue usando la simulación JSON.
const sinSesion = () => Object.assign(new Error('Inicia sesión para continuar.'), { status: 401 });

function cerrarSesionLocal(simulation, avisar = false) {
  borrarSesion();
  simulation.syncUser(null);
  if (avisar) window.dispatchEvent(new Event('cpc-auth-expired'));
}

// Ejecuta una llamada protegida del backend con el token de la sesión.
// Si el backend responde 401 (token inválido o vencido) cierra la sesión.
async function conToken(simulation, llamada) {
  const actual = leerSesion();
  if (!actual) throw sinSesion();
  try {
    return await llamada(actual.token);
  } catch (e) {
    if (e.status === 401) cerrarSesionLocal(simulation, true);
    throw e;
  }
}

async function iniciarSesion(simulation, correo, password) {
  const { token, usuario } = await iniciarSesionAPI(correo, password);
  if (!token || !usuario?.rol || usuario?.id == null) {
    throw new Error('La respuesta del servidor no contiene una sesión válida.');
  }
  guardarSesion({ rol: usuario.rol, id: usuario.id, token });
  const user = aUsuarioCPC(usuario);
  simulation.syncUser(user);
  return user;
}

export async function api(path, options = {}) {
  const simulation = localSimulation();
  const method = options.method || 'GET';
  const body = options.body || {};

  // Si el token ya venció, se cierra la sesión antes de cualquier petición.
  const sesion = leerSesion();
  if (sesion && sesionExpirada(sesion)) cerrarSesionLocal(simulation, true);

  /* ---------- Panel admin: usuarios ---------- */
  if (path === '/admin/model' && method === 'GET' && leerSesion()) {
    // El modelo sale de la simulación, pero usuarios y roles vienen de MySQL.
    const modelo = await simulation.request(path, options);
    try {
      const { usuarios, roles } = await conToken(simulation, listarUsuariosAPI);
      return { ...modelo, usuarios: usuarios.map(aFilaUsuario), roles: roles.map(aFilaRol) };
    } catch (e) {
      if (e.status !== 403) throw e;
      // El empleado no administra usuarios: solo recibe nombres para mostrar compradores.
      const { usuarios } = await conToken(simulation, listarDirectorioAPI);
      return { ...modelo, usuarios: usuarios.map(aFilaDirectorio) };
    }
  }

  const rutaUsuario = path.match(/^\/admin\/model\/usuarios(?:\/(\d+))?$/);
  if (rutaUsuario) {
    const id = rutaUsuario[1];
    if (method === 'DELETE') {
      throw Object.assign(new Error('Los usuarios no se pueden eliminar.'), { status: 405 });
    }
    if (method === 'POST' && !id) {
      return conToken(simulation, (t) => crearUsuarioAPI(t, aCuerpoUsuario(body, true)));
    }
    if (method === 'PUT' && id) {
      return conToken(simulation, (t) => editarUsuarioAPI(t, id, aCuerpoUsuario(body, false)));
    }
  }

  if (!path.startsWith('/auth/')) return simulation.request(path, options);

  /* ---------- Autenticación ---------- */
  if (path === '/auth/login' && method === 'POST') {
    return iniciarSesion(simulation, (body.email || '').trim().toLowerCase(), body.password);
  }

  if (path === '/auth/register' && method === 'POST') {
    await registrarClienteAPI(body);
    // El formulario del CPC espera quedar con la sesión iniciada tras registrarse.
    return iniciarSesion(simulation, body.email.trim().toLowerCase(), body.password);
  }

  if (path === '/auth/me' && method === 'GET') {
    const user = aUsuarioCPC(await conToken(simulation, obtenerPerfilAPI));
    // El rol pudo cambiar desde que se inició sesión: se deja el actual.
    guardarSesion({ rol: user.role, id: user.id, token: leerSesion().token });
    simulation.syncUser(user);
    return user;
  }

  if (path === '/auth/logout') {
    cerrarSesionLocal(simulation);
    return { ok: true };
  }

  // Editar perfil, cambiar contraseña, etc.: pendientes de conectar al backend.
  throw Object.assign(new Error('Esta opción de la cuenta aún no está conectada al servidor.'), { status: 501 });
}
