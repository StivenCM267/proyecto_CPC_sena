import { localSimulation } from './simulation.js';
import {
  iniciarSesionAPI, registrarClienteAPI, obtenerPerfilAPI,
  leerSesion, guardarSesion, borrarSesion, sesionExpirada, aUsuarioCPC
} from './authService.js';
import { SECCIONES_BD, listarCatalogosAPI, crearRegistroAPI, editarRegistroAPI, catalogoPublicoAPI } from './catalogosService.js';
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

// La simulación guarda una copia de los catálogos que ya viven en MySQL.
// Se refresca cada 30 s (o al instante tras guardar un cambio) para que el sitio
// público y el panel muestren lo mismo. Si el backend no responde, se usa la copia.
let ultimaSync = 0;
let sincronizando = null;
function sincronizarCatalogos(simulation, forzar = false) {
  if (!forzar && Date.now() - ultimaSync < 30000) return Promise.resolve();
  if (!sincronizando) {
    sincronizando = catalogoPublicoAPI()
      .then((tablas) => {
        simulation.syncTables(tablas);
        ultimaSync = Date.now();
      })
      .catch(() => {
        ultimaSync = Date.now() - 25000; // reintenta en unos 5 s
      })
      .finally(() => {
        sincronizando = null;
      });
  }
  return sincronizando;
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

// Usuarios del panel: el admin recibe la lista completa con roles; el empleado, solo nombres.
async function cargarUsuarios(simulation) {
  try {
    const { usuarios, roles } = await conToken(simulation, listarUsuariosAPI);
    return { usuarios: usuarios.map(aFilaUsuario), roles: roles.map(aFilaRol) };
  } catch (e) {
    if (e.status !== 403) throw e;
    const { usuarios } = await conToken(simulation, listarDirectorioAPI);
    return { usuarios: usuarios.map(aFilaDirectorio) };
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

  /* ---------- Panel admin ---------- */
  if (path === '/admin/model' && method === 'GET' && leerSesion()) {
    // El modelo sale de la simulación, pero usuarios, roles y catálogos vienen de MySQL.
    await sincronizarCatalogos(simulation, true);
    const modelo = simulation.request(path, options);
    const [usuarios, catalogos] = await Promise.all([
      cargarUsuarios(simulation),
      conToken(simulation, listarCatalogosAPI),
    ]);
    return { ...modelo, ...catalogos, ...usuarios };
  }

  // Catálogos (destinos, colegios, cursos, estados, métodos de pago): crear y editar en MySQL
  const rutaCatalogo = path.match(/^\/admin\/model\/([a-z_]+)(?:\/(\d+))?$/);
  if (rutaCatalogo && SECCIONES_BD.includes(rutaCatalogo[1])) {
    const [, seccion, id] = rutaCatalogo;
    if (method === 'DELETE') {
      throw Object.assign(new Error('Este registro no se puede eliminar; si ya no se usa, inactívalo.'), { status: 405 });
    }
    let resultado = null;
    if (method === 'POST' && !id) {
      resultado = await conToken(simulation, (t) => crearRegistroAPI(t, seccion, body));
    } else if (method === 'PUT' && id) {
      resultado = await conToken(simulation, (t) => editarRegistroAPI(t, seccion, id, body));
    }
    if (resultado) {
      ultimaSync = 0; // el sitio público debe ver el cambio en su próxima lectura
      return resultado.registro;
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

  if (!path.startsWith('/auth/')) {
    await sincronizarCatalogos(simulation);
    const resultado = simulation.request(path, options);
    if (path === '/catalog' && method === 'GET') {
      // El registro solo ofrece colegios activos (y los cursos de esos colegios)
      const activos = new Set(resultado.schools.filter((s) => s.id_estado_colegio === 1).map((s) => s.id_colegio));
      return {
        ...resultado,
        schools: resultado.schools.filter((s) => activos.has(s.id_colegio)),
        courses: resultado.courses.filter((c) => activos.has(c.id_colegio_curso)),
      };
    }
    return resultado;
  }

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
