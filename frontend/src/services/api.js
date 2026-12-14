import {
  iniciarSesionAPI, registrarClienteAPI, solicitarRecuperacionAPI, restablecerPasswordAPI, obtenerPerfilAPI, actualizarPerfilAPI, cambiarPasswordAPI,
  leerSesion, guardarSesion, borrarSesion, sesionExpirada, aUsuarioCPC, API, peticion
} from './authService.js';
import { calcularCotizacionAPI } from './cotizacionesService.js';
import {
  guardarCotizacionAPI, reservarAPI, cancelarVentaAPI, portalAPI, crearBoletaAPI,
  registrarAbonoAPI, agregarLineaAPI, editarLineaAPI, quitarLineaAPI
} from './ventasService.js';
import { SECCIONES_BD, listarCatalogosAPI, crearRegistroAPI, editarRegistroAPI, catalogoPublicoAPI } from './catalogosService.js';
import {
  listarUsuariosAPI, listarDirectorioAPI, crearUsuarioAPI, editarUsuarioAPI,
  aFilaUsuario, aFilaDirectorio, aFilaRol, aCuerpoUsuario
} from './adminUsuariosService.js';
import { enviarContactoAPI, suscribirNewsletterAPI } from './comunicacionService.js';

// Punto único por el que las pantallas piden datos. Todo viene del backend (Express + MySQL + JWT):
// el token vive en sessionStorage y el servidor decide qué puede ver o hacer cada rol.
// `api(ruta, opciones)` conserva las rutas que ya usaban las pantallas y las traduce a la API real.
const sinSesion = () => Object.assign(new Error('Inicia sesión para continuar.'), { status: 401 });
const noPermitido = (mensaje, status = 405) => Object.assign(new Error(mensaje), { status });

function cerrarSesionLocal(avisar = false) {
  borrarSesion();
  if (avisar) window.dispatchEvent(new Event('cpc-auth-expired'));
}

// Ejecuta una llamada protegida con el token de la sesión.
// Si el backend responde 401 (token inválido o vencido) cierra la sesión.
async function conToken(llamada) {
  const actual = leerSesion();
  if (!actual) throw sinSesion();
  try {
    return await llamada(actual.token);
  } catch (e) {
    if (e.status === 401) cerrarSesionLocal(true);
    throw e;
  }
}

// Reservar, guardar cotizaciones y pagar exigen cuenta (reglas 4.13 y 6.1)
function pedirCuenta() {
  if (!leerSesion()) {
    throw Object.assign(new Error('Inicia sesión o crea tu cuenta para continuar.'), { status: 401 });
  }
}

// Formato que esperan las pantallas públicas (catálogo, registro, armador de planes)
async function catalogo() {
  const t = await catalogoPublicoAPI();
  const activos = new Set(t.colegios.filter((c) => c.id_estado_colegio === 1).map((c) => c.id_colegio));
  return {
    items: t.catalogo_items.filter((i) => i.estado_item === 'activo'),
    destinations: t.destinos,
    schools: t.colegios.filter((c) => activos.has(c.id_colegio)), // solo colegios activos
    courses: t.curso.filter((c) => activos.has(c.id_colegio_curso)),
    paymentMethods: t.metodos_pagos,
  };
}

// Usuarios del panel: el admin recibe la lista completa con roles; el empleado, solo nombres.
async function cargarUsuarios() {
  try {
    const { usuarios, roles } = await conToken(listarUsuariosAPI);
    return { usuarios: usuarios.map(aFilaUsuario), roles: roles.map(aFilaRol) };
  } catch (e) {
    if (e.status !== 403) throw e;
    const { usuarios } = await conToken(listarDirectorioAPI);
    return { usuarios: usuarios.map(aFilaDirectorio) };
  }
}

async function iniciarSesion(correo, password) {
  const { token, usuario } = await iniciarSesionAPI(correo, password);
  if (!token || !usuario?.rol || usuario?.id == null) {
    throw new Error('La respuesta del servidor no contiene una sesión válida.');
  }
  guardarSesion({ rol: usuario.rol, id: usuario.id, token });
  return aUsuarioCPC(usuario);
}

export async function api(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body || {};

  // Si el token ya venció, se cierra la sesión antes de cualquier petición.
  const sesion = leerSesion();
  if (sesion && sesionExpirada(sesion)) cerrarSesionLocal(true);

  /* ---------- Público ---------- */
  if (path === '/catalog' && method === 'GET') return catalogo();

  // El SERVIDOR calcula el dinero (precios de MySQL, descuento, IVA, total).
  if (path === '/quotes' && method === 'POST') {
    return calcularCotizacionAPI({ items: body.items, code: body.code });
  }
  if (path === '/contact' && method === 'POST') {
    return { ok: true, message: (await enviarContactoAPI(body)).mensaje };
  }
  if (path === '/newsletter' && method === 'POST') {
    return { ok: true, message: (await suscribirNewsletterAPI(body)).mensaje };
  }

  /* ---------- Autenticación y Mi cuenta ---------- */
  if (path === '/auth/login' && method === 'POST') {
    return iniciarSesion((body.email || '').trim().toLowerCase(), body.password);
  }

  if (path === '/auth/register' && method === 'POST') {
    await registrarClienteAPI(body);
    // El formulario del CPC espera quedar con la sesión iniciada tras registrarse.
    return iniciarSesion(body.email.trim().toLowerCase(), body.password);
  }

  // Recuperar contraseña: el servidor responde igual exista o no el correo
  if (path === '/auth/forgot' && method === 'POST') {
    return solicitarRecuperacionAPI((body.email || '').trim().toLowerCase());
  }
  if (path === '/auth/reset' && method === 'POST') {
    return restablecerPasswordAPI(body.token, body.password);
  }

  if (path === '/auth/me' && method === 'GET') {
    const user = aUsuarioCPC(await conToken(obtenerPerfilAPI));
    // El rol pudo cambiar desde que se inició sesión: se deja el actual.
    guardarSesion({ rol: user.role, id: user.id, token: leerSesion().token });
    return user;
  }

  if (path === '/auth/me' && method === 'PATCH') {
    const usuario = await conToken((t) =>
      actualizarPerfilAPI(t, { correo: body.email, telefono: body.phone, contrasenaActual: body.currentPassword }));
    return aUsuarioCPC(usuario);
  }

  if (path === '/auth/password' && method === 'PATCH') {
    await conToken((t) => cambiarPasswordAPI(t, { contrasenaActual: body.currentPassword, contrasenaNueva: body.password }));
    return { ok: true };
  }

  if (path === '/auth/logout') {
    cerrarSesionLocal();
    return { ok: true };
  }

  /* ---------- Cliente / estudiante ---------- */
  if (path === '/bookings/guest') {
    throw noPermitido('Para reservar debes iniciar sesión o crear tu cuenta.', 401);
  }
  if (path === '/saved-quotes' && method === 'POST') {
    pedirCuenta();
    return conToken((t) => guardarCotizacionAPI(t, body));
  }
  if (path === '/bookings' && method === 'POST') {
    pedirCuenta();
    return conToken((t) => reservarAPI(t, body));
  }
  const rutaCancelar = path.match(/^\/(?:admin\/)?bookings\/(\d+)\/cancel$/);
  if (rutaCancelar && method === 'POST') {
    return conToken((t) => cancelarVentaAPI(t, rutaCancelar[1]));
  }
  if (path === '/tickets' && method === 'POST') {
    return conToken((t) => crearBoletaAPI(t, body.code));
  }
  if (path === '/portal/model' && method === 'GET') {
    // Catálogo, ventas, cotizaciones, abonos y boletas del usuario: todo de MySQL.
    const { usuario, ...tablas } = await conToken(portalAPI);
    return { ...tablas, usuarios: usuario ? [aFilaUsuario(usuario)] : [] };
  }

  /* ---------- Panel (personal) ---------- */
  if (path === '/admin/model' && method === 'GET') {
    const [catalogos, usuarios] = await Promise.all([conToken(listarCatalogosAPI), cargarUsuarios()]);
    return { ...catalogos, ...usuarios };
  }

  // Firma para subir una imagen a Cloudinary (el archivo no pasa por la API)
  if (path === '/admin/uploads/firma' && method === 'POST') {
    return conToken((t) => peticion(`${API}/admin/uploads/firma`, { metodo: 'POST', token: t }));
  }

  // Abonos: solo se registran (no se editan ni se borran, regla 8.6)
  if (path === '/admin/model/abonos' && method === 'POST') {
    return conToken((t) => registrarAbonoAPI(t, body.id_venta_abono, { valor_abono: body.valor_abono, fecha_abono: body.fecha_abono }));
  }
  // Estas secciones las genera el sistema: en el panel solo se consultan
  if (/^\/admin\/model\/(abonos|ventas|cotizaciones|detalles_ventas|reservas|boletas|mensajes_contacto|suscriptores_newsletter)(\/|$)/.test(path)) {
    throw noPermitido('Esta sección es de consulta: la genera el sistema (use el detalle de la venta).');
  }

  // Servicios de una venta (ajustes del personal): se identifican por su id de detalle
  const rutaLinea = path.match(/^\/admin\/bookings\/(\d+)\/items(?:\/(\d+))?$/);
  if (rutaLinea) {
    const [, idVenta, idDetalle] = rutaLinea;
    if (method === 'POST' && !idDetalle) return conToken((t) => agregarLineaAPI(t, idVenta, body));
    if (method === 'PUT' && idDetalle) return conToken((t) => editarLineaAPI(t, idVenta, idDetalle, body));
    if (method === 'DELETE' && idDetalle) return conToken((t) => quitarLineaAPI(t, idVenta, idDetalle));
  }

  // Usuarios del panel
  const rutaUsuario = path.match(/^\/admin\/model\/usuarios(?:\/(\d+))?$/);
  if (rutaUsuario) {
    const id = rutaUsuario[1];
    if (method === 'DELETE') throw noPermitido('Los usuarios no se pueden eliminar.');
    if (method === 'POST' && !id) return conToken((t) => crearUsuarioAPI(t, aCuerpoUsuario(body, true)));
    if (method === 'PUT' && id) return conToken((t) => editarUsuarioAPI(t, id, aCuerpoUsuario(body, false)));
  }

  // Catálogos (destinos, colegios, cursos, servicios, estados, métodos de pago, códigos)
  const rutaCatalogo = path.match(/^\/admin\/model\/([a-z_]+)(?:\/(\d+))?$/);
  if (rutaCatalogo && SECCIONES_BD.includes(rutaCatalogo[1])) {
    const [, seccion, id] = rutaCatalogo;
    if (method === 'DELETE') {
      throw noPermitido('Este registro no se puede eliminar; si ya no se usa, inactívalo.');
    }
    let resultado = null;
    if (method === 'POST' && !id) resultado = await conToken((t) => crearRegistroAPI(t, seccion, body));
    else if (method === 'PUT' && id) resultado = await conToken((t) => editarRegistroAPI(t, seccion, id, body));
    if (resultado) return resultado.registro;
  }

  throw noPermitido('La ruta solicitada no existe.', 404);
}
