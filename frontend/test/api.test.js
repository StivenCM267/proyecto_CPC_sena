// Pruebas de src/services/api.js: cómo traduce lo que piden las pantallas a la API real
// (con un servidor falso: no necesita backend ni base de datos).
import test from "node:test";
import assert from "node:assert/strict";

const memoria = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const base64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const tokenQueVenceEn = (segundos) => `${base64({ alg: "HS256" })}.${base64({ sub: "4", rol: "admin", exp: Math.floor(Date.now() / 1000) + segundos })}.firma`;

let llamadas;
let rutas;
let eventos;
let api;
let leerSesion;

test.before(async () => {
  globalThis.sessionStorage = memoria();
  globalThis.window = { dispatchEvent: (e) => eventos.push(e.type) };
  globalThis.fetch = async (url, opciones = {}) => {
    const clave = `${opciones.method || "GET"} ${url}`;
    llamadas.push({ clave, cabeceras: opciones.headers || {}, cuerpo: opciones.body ? JSON.parse(opciones.body) : undefined });
    const respuesta = rutas[clave];
    if (!respuesta) return { ok: false, status: 404, json: async () => ({ mensaje: `sin ruta falsa: ${clave}` }) };
    const [status, cuerpo] = typeof respuesta === "function" ? respuesta(opciones) : respuesta;
    return { ok: status < 400, status, json: async () => cuerpo };
  };
  ({ api } = await import("../src/services/api.js"));
  ({ leerSesion } = await import("../src/services/authService.js"));
});

test.beforeEach(() => {
  llamadas = [];
  rutas = {};
  eventos = [];
  sessionStorage.removeItem("sesionCPC");
});

const abrirSesion = (rol = "admin", id = 4) => sessionStorage.setItem("sesionCPC", JSON.stringify({ rol, id, token: tokenQueVenceEn(3600) }));
const falla = async (promesa, estado, texto) => {
  try { await promesa; } catch (e) {
    if (estado) assert.equal(e.status, estado, e.message);
    if (texto) assert.match(e.message, texto);
    return e;
  }
  assert.fail("debía fallar");
};

test("/catalog: entrega el formato de las pantallas y oculta servicios, colegios y cursos inactivos", async () => {
  rutas["GET /api/catalogo/publico"] = [200, {
    catalogo_items: [{ id_item: 1, estado_item: "activo" }, { id_item: 2, estado_item: "inactivo" }],
    destinos: [{ id_destino: 1 }],
    colegios: [{ id_colegio: 1, id_estado_colegio: 1 }, { id_colegio: 2, id_estado_colegio: 2 }],
    curso: [{ id_curso: 1, id_colegio_curso: 1 }, { id_curso: 2, id_colegio_curso: 2 }],
    metodos_pagos: [{ id_metodo_pago: 1 }]
  }];
  const c = await api("/catalog");
  assert.deepEqual(Object.keys(c).sort(), ["courses", "destinations", "items", "paymentMethods", "schools"]);
  assert.deepEqual(c.items.map((i) => i.id_item), [1]);
  assert.deepEqual(c.schools.map((s) => s.id_colegio), [1]);
  assert.deepEqual(c.courses.map((x) => x.id_curso), [1]);
});

test("/quotes: solo envía qué servicios y el código; el total lo trae el servidor", async () => {
  rutas["POST /api/cotizaciones/calcular"] = [200, { total: 1039500, items: [] }];
  const r = await api("/quotes", { method: "POST", body: { items: [{ id: 2, quantity: 2 }], code: "PROM11", total: 1, price: 1 } });
  assert.equal(r.total, 1039500);
  assert.deepEqual(llamadas[0].cuerpo, { items: [{ id: 2, quantity: 2 }], code: "PROM11" });
});

test("login: guarda {rol, id, token} en sessionStorage y entrega el usuario en el formato de las pantallas", async () => {
  rutas["POST /api/auth/login"] = (o) => [200, { token: "t.o.k", usuario: { id: 4, nombre: "Diego", correo: "diego@x.co", telefono: null, rol: "admin", tipoDocumento: "CC", numeroDocumento: "1", idColegio: null, idCurso: null, fechaRegistro: "2026-08-06", permisos: { ventas: ["ver", "editar"] } } }];
  const u = await api("/auth/login", { method: "POST", body: { email: " Diego@X.co ", password: "Cpc2026*Demo" } });
  assert.deepEqual(JSON.parse(sessionStorage.getItem("sesionCPC")), { rol: "admin", id: 4, token: "t.o.k" });
  assert.equal(u.name, "Diego");
  assert.equal(u.role, "admin");
  assert.equal(u.phone, "");
  assert.deepEqual(u.permissions.ventas, ["ver", "editar"]);
  assert.equal(llamadas[0].cuerpo.correo, "diego@x.co", "el correo se envía en minúsculas y sin espacios");
});

test("registro: crea la cuenta y deja la sesión iniciada", async () => {
  const usuario = { id: 9, nombre: "Laura", correo: "l@x.co", rol: "cliente" };
  rutas["POST /api/auth/registro"] = [201, { usuario }];
  rutas["POST /api/auth/login"] = [200, { token: "a.b.c", usuario }];
  const u = await api("/auth/register", { method: "POST", body: { name: "Laura", email: "l@x.co", password: "MiClave2026", documentType: "CC", document: "123456", schoolId: null, courseId: null } });
  assert.equal(u.role, "cliente");
  assert.deepEqual(llamadas.map((l) => l.clave), ["POST /api/auth/registro", "POST /api/auth/login"]);
  assert.equal(leerSesion().token, "a.b.c");
});

test("/auth/me: sin sesión → 401 sin llamar al servidor; el servidor responde 401 → se cierra la sesión", async () => {
  await falla(api("/auth/me"), 401);
  assert.equal(llamadas.length, 0);
  abrirSesion();
  rutas["GET /api/auth/me"] = [401, { mensaje: "Token inválido o vencido" }];
  await falla(api("/auth/me"), 401);
  assert.equal(leerSesion(), null);
  assert.ok(eventos.includes("cpc-auth-expired"));
});

test("/auth/me: actualiza el rol guardado si cambió en el servidor", async () => {
  abrirSesion("cliente", 3);
  rutas["GET /api/auth/me"] = [200, { usuario: { id: 3, nombre: "Mariana", correo: "m@x.co", rol: "empleado" } }];
  await api("/auth/me");
  assert.equal(leerSesion().rol, "empleado");
});

test("un token vencido cierra la sesión antes de cualquier petición", async () => {
  sessionStorage.setItem("sesionCPC", JSON.stringify({ rol: "admin", id: 4, token: tokenQueVenceEn(-60) }));
  rutas["GET /api/catalogo/publico"] = [200, { catalogo_items: [], destinos: [], colegios: [], curso: [], metodos_pagos: [] }];
  await api("/catalog");
  assert.equal(leerSesion(), null);
  assert.ok(eventos.includes("cpc-auth-expired"));
});

test("reservar y guardar cotizaciones: sin sesión no llaman al servidor; el invitado ya no existe", async () => {
  await falla(api("/bookings", { method: "POST", body: { items: [{ id: 2, quantity: 1 }], date: "2027-06-15" } }), 401, /Inicia sesión o crea tu cuenta/);
  await falla(api("/saved-quotes", { method: "POST", body: { items: [] } }), 401, /Inicia sesión/);
  await falla(api("/bookings/guest", { method: "POST", body: {} }), 401, /iniciar sesión o crear tu cuenta/);
  assert.equal(llamadas.length, 0);
});

test("reservar con sesión: envía el token y el cuerpo; devuelve la reserva del servidor", async () => {
  abrirSesion("cliente", 3);
  rutas["POST /api/ventas"] = [201, { id: 7, kind: "booking", total: 1039500 }];
  const r = await api("/bookings", { method: "POST", body: { items: [{ id: 2, quantity: 2 }], date: "2027-06-15", paymentMode: "abono" } });
  assert.equal(r.id, 7);
  assert.match(llamadas[0].cabeceras.Authorization, /^Bearer /);
  assert.equal(llamadas[0].cuerpo.paymentMode, "abono");
});

test("un error del servidor llega con su mensaje y su código", async () => {
  abrirSesion("cliente", 3);
  rutas["POST /api/ventas"] = [409, { mensaje: 'No hay cupos suficientes en "Plan" (disponibles: 3)' }];
  await falla(api("/bookings", { method: "POST", body: { items: [{ id: 2, quantity: 9 }], date: "2027-06-15" } }), 409, /No hay cupos/);
});

test("/portal/model: el perfil llega como fila de usuarios para las pantallas", async () => {
  abrirSesion("cliente", 3);
  rutas["GET /api/portal"] = [200, { ventas: [], usuario: { id: 3, nombre: "Mariana", correo: "m@x.co", telefono: "300", tipoDocumento: "CC", numeroDocumento: "1", idRol: 2, idEstado: 1, idColegio: null, idCurso: null, fechaRegistro: "2026-08-06" } }];
  const m = await api("/portal/model");
  assert.equal(m.usuarios[0].id_usuario, 3);
  assert.equal(m.usuarios[0].nombres_usuario, "Mariana");
  assert.equal(m.usuario, undefined);
});

test("/admin/model: el admin recibe usuarios y roles completos; el empleado, solo el directorio", async () => {
  abrirSesion("admin", 4);
  rutas["GET /api/admin/catalogos"] = [200, { destinos: [{ id_destino: 1 }], ventas: [] }];
  rutas["GET /api/admin/usuarios"] = [200, { usuarios: [{ id: 1, nombre: "Camila", correo: "c@x.co", idRol: 3, rol: "estudiante", idEstado: 1 }], roles: [{ id: 3, codigo: "estudiante", nombre: "Estudiante" }] }];
  let m = await api("/admin/model");
  assert.equal(m.usuarios[0].id_rol_usuario, 3);
  assert.equal(m.roles[0].codigo_rol, "estudiante");
  abrirSesion("empleado", 5);
  rutas["GET /api/admin/usuarios"] = [403, { mensaje: "No tienes permisos" }];
  rutas["GET /api/admin/usuarios/directorio"] = [200, { usuarios: [{ id: 1, nombre: "Camila", correo: "c@x.co", idEstado: 1 }] }];
  m = await api("/admin/model");
  assert.deepEqual(Object.keys(m.usuarios[0]).sort(), ["correo_usuario", "id_estado_usuario", "id_usuario", "nombres_usuario"]);
  assert.equal(m.roles, undefined);
});

test("panel: los catálogos se editan con PATCH, no se eliminan y las secciones del sistema son de consulta", async () => {
  abrirSesion("admin", 4);
  rutas["PATCH /api/admin/catalogos/destinos/3"] = [200, { registro: { id_destino: 3, nombre_destino: "Nuevo" } }];
  rutas["POST /api/admin/catalogos/codigos_descuento"] = [201, { registro: { id_codigo: 9, codigo: "VERANO25" } }];
  assert.equal((await api("/admin/model/destinos/3", { method: "PUT", body: { nombre_destino: "Nuevo" } })).nombre_destino, "Nuevo");
  assert.equal((await api("/admin/model/codigos_descuento", { method: "POST", body: { codigo: "verano25", porcentaje_descuento: 0.15 } })).codigo, "VERANO25");
  const antes = llamadas.length;
  await falla(api("/admin/model/destinos/3", { method: "DELETE" }), 405, /inactívalo/);
  await falla(api("/admin/model/usuarios/3", { method: "DELETE" }), 405);
  for (const seccion of ["ventas", "abonos/1", "cotizaciones", "detalles_ventas", "reservas", "boletas", "mensajes_contacto", "suscriptores_newsletter"]) {
    await falla(api(`/admin/model/${seccion}`, { method: seccion === "abonos/1" ? "DELETE" : "PUT", body: {} }), 405);
  }
  assert.equal(llamadas.length, antes, "nada de eso llega al servidor");
});

test("panel: abonos, ajustes de una venta por id de detalle y cancelar", async () => {
  abrirSesion("empleado", 5);
  rutas["POST /api/admin/ventas/1/abonos"] = [201, { ok: true, id: 3 }];
  rutas["POST /api/admin/ventas/1/lineas"] = [201, { ok: true }];
  rutas["PATCH /api/admin/ventas/1/lineas/12"] = [200, { ok: true }];
  rutas["DELETE /api/admin/ventas/1/lineas/12"] = [200, { ok: true }];
  rutas["POST /api/ventas/1/cancelar"] = [200, { ok: true }];
  await api("/admin/model/abonos", { method: "POST", body: { id_venta_abono: 1, valor_abono: 50000, fecha_abono: "2026-11-18", id_usuario_abono: 3 } });
  assert.deepEqual(llamadas[0].cuerpo, { valor_abono: 50000, fecha_abono: "2026-11-18" }, "el usuario del formulario no viaja: lo pone el servidor");
  await api("/admin/bookings/1/items", { method: "POST", body: { id: 4, quantity: 1 } });
  await api("/admin/bookings/1/items/12", { method: "PUT", body: { quantity: 2 } });
  await api("/admin/bookings/1/items/12", { method: "DELETE" });
  await api("/admin/bookings/1/cancel", { method: "POST" });
  assert.equal(llamadas.length, 5);
});

test("panel: usuarios — el formulario se traduce a lo que espera el servidor", async () => {
  abrirSesion("admin", 4);
  rutas["PATCH /api/admin/usuarios/3"] = [200, { usuario: {} }];
  rutas["POST /api/admin/usuarios"] = [201, { usuario: {} }];
  await api("/admin/model/usuarios/3", { method: "PUT", body: { nombres_usuario: "Mariana", correo_usuario: "m@x.co", id_rol_usuario: "3", id_colegio_usuario: 2, id_curso_pertenece_usuario: 3, tipo_documento_usuario: "CC" } });
  assert.deepEqual(llamadas[0].cuerpo, { nombre: "Mariana", correo: "m@x.co", idRol: 3, idColegio: 2, idCurso: 3 });
  await api("/admin/model/usuarios", { method: "POST", body: { nombres_usuario: "Nuevo", correo_usuario: "n@x.co", contrasena_usuario: "ClaveSegura1", telefono_usuario: "", tipo_documento_usuario: "CC", numero_documento_usuario: "99999", id_rol_usuario: 1 } });
  assert.equal(llamadas[1].cuerpo.password, "ClaveSegura1");
  assert.equal(llamadas[1].cuerpo.numeroDocumento, "99999");
});

test("Mi cuenta: teléfono, correo y contraseña; una contraseña incorrecta (400) NO cierra la sesión", async () => {
  abrirSesion("cliente", 3);
  rutas["PATCH /api/auth/me"] = [200, { usuario: { id: 3, nombre: "Mariana", correo: "nuevo@x.co", telefono: "300", rol: "cliente" } }];
  const u = await api("/auth/me", { method: "PATCH", body: { email: "nuevo@x.co", currentPassword: "Cpc2026*Demo" } });
  assert.equal(u.email, "nuevo@x.co");
  assert.deepEqual(llamadas[0].cuerpo, { correo: "nuevo@x.co", contrasenaActual: "Cpc2026*Demo" });
  rutas["PATCH /api/auth/password"] = [400, { mensaje: "La contraseña actual es incorrecta" }];
  await falla(api("/auth/password", { method: "PATCH", body: { currentPassword: "mala", password: "NuevaClave2026" } }), 400, /incorrecta/);
  assert.ok(leerSesion(), "la sesión sigue abierta");
  assert.deepEqual(llamadas[1].cuerpo, { contrasenaActual: "mala", contrasenaNueva: "NuevaClave2026" });
});

test("contacto y newsletter: devuelven el mensaje del servidor", async () => {
  rutas["POST /api/contacto"] = [201, { mensaje: "¡Gracias!" }];
  rutas["POST /api/newsletter"] = [201, { mensaje: "¡Listo!" }];
  assert.equal((await api("/contact", { method: "POST", body: { name: "Ana", email: "a@x.co", subject: "x", message: "hola mundo largo" } })).message, "¡Gracias!");
  assert.equal((await api("/newsletter", { method: "POST", body: { email: "a@x.co" } })).message, "¡Listo!");
});

test("si no se puede conectar con el servidor, el mensaje es claro; las rutas desconocidas dan 404", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => { throw new TypeError("fetch failed"); };
  await falla(api("/catalog"), undefined, /No se pudo conectar con el servidor/);
  globalThis.fetch = original;
  await falla(api("/ruta/que/no/existe"), 404);
});
