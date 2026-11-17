import { localSimulation } from './simulation.js';
import {
  iniciarSesionAPI, registrarClienteAPI, obtenerPerfilAPI,
  leerSesion, guardarSesion, borrarSesion, sesionExpirada, aUsuarioCPC
} from './authService.js';

// Autenticación REAL (backend + MySQL + JWT en sessionStorage).
// Todo lo demás (catálogo, reservas, panel admin...) sigue usando la simulación JSON.
const sinSesion = () => Object.assign(new Error('Inicia sesión para continuar.'), { status: 401 });

function cerrarSesionLocal(simulation, avisar = false) {
  borrarSesion();
  simulation.syncUser(null);
  if (avisar) window.dispatchEvent(new Event('cpc-auth-expired'));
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

  if (!path.startsWith('/auth/')) return simulation.request(path, options);

  if (path === '/auth/login' && method === 'POST') {
    return iniciarSesion(simulation, (body.email || '').trim().toLowerCase(), body.password);
  }

  if (path === '/auth/register' && method === 'POST') {
    await registrarClienteAPI(body);
    // El formulario del CPC espera quedar con la sesión iniciada tras registrarse.
    return iniciarSesion(simulation, body.email.trim().toLowerCase(), body.password);
  }

  if (path === '/auth/me' && method === 'GET') {
    const actual = leerSesion();
    if (!actual) throw sinSesion();
    try {
      const user = aUsuarioCPC(await obtenerPerfilAPI(actual.token));
      simulation.syncUser(user);
      return user;
    } catch (e) {
      if (e.status === 401) cerrarSesionLocal(simulation, true);
      throw e;
    }
  }

  if (path === '/auth/logout') {
    cerrarSesionLocal(simulation);
    return { ok: true };
  }

  // Editar perfil, cambiar contraseña, etc.: pendientes de conectar al backend.
  throw Object.assign(new Error('Esta opción de la cuenta aún no está conectada al servidor.'), { status: 501 });
}
