const test = require("node:test");
const assert = require("node:assert/strict");
const { iniciar, CUENTAS } = require("./helpers");
const { permisosDe, puede } = require("../src/config/permisos");

let api;
let admin, empleado, cliente;
test.before(async () => {
  api = await iniciar();
  [admin, empleado, cliente] = await Promise.all([CUENTAS.admin, CUENTAS.empleado, CUENTAS.cliente].map((c) => api.login(c)));
});
test.after(async () => { await api.cerrar(); });

const usuario = (extra = {}) => ({ nombre: "Nuevo Usuario", correo: `nuevo${Math.random().toString(36).slice(2, 8)}@example.com`, tipoDocumento: "CC", numeroDocumento: String(Math.floor(1e6 + Math.random() * 9e8)), password: "ClaveSegura1", idRol: 2, ...extra });

test("matriz de permisos: nadie puede eliminar; cliente y estudiante no tienen acceso al panel", () => {
  for (const rol of ["admin", "empleado", "cliente", "estudiante"]) {
    for (const acciones of Object.values(permisosDe(rol))) assert.ok(!acciones.includes("eliminar"), `${rol} no debe poder eliminar`);
  }
  assert.deepEqual(permisosDe("cliente"), {});
  assert.deepEqual(permisosDe("estudiante"), {});
  assert.deepEqual(permisosDe("rol-inventado"), {});
});

test("matriz: el empleado consulta catálogos, ajusta ventas y registra abonos; no gestiona usuarios", () => {
  assert.equal(puede("empleado", "usuarios", "ver"), false);
  assert.equal(puede("empleado", "destinos", "ver"), true);
  assert.equal(puede("empleado", "destinos", "editar"), false);
  assert.equal(puede("empleado", "ventas", "editar"), true);
  assert.equal(puede("empleado", "ventas", "crear"), false);
  assert.equal(puede("empleado", "abonos", "crear"), true);
  assert.equal(puede("empleado", "abonos", "editar"), false);
  assert.equal(puede("admin", "usuarios", "editar"), true);
  assert.equal(puede("admin", "cotizaciones", "editar"), false, "las cotizaciones las genera el sistema");
});

test("sin token → 401; cliente y empleado → 403 en la gestión de usuarios", async () => {
  assert.equal((await api.http("GET", "/admin/usuarios")).http, 401);
  for (const token of [cliente, empleado]) {
    assert.equal((await api.http("GET", "/admin/usuarios", token)).http, 403);
    assert.equal((await api.http("POST", "/admin/usuarios", token, usuario())).http, 403);
    assert.equal((await api.http("PATCH", "/admin/usuarios/1", token, { nombre: "Hack", correo: "h@x.co", idRol: 1 })).http, 403);
  }
});

test("directorio: lo ve el personal (solo id, nombre, correo y estado); el cliente no", async () => {
  const r = await api.http("GET", "/admin/usuarios/directorio", empleado);
  assert.equal(r.http, 200);
  assert.deepEqual(Object.keys(r.usuarios[0]).sort(), ["correo", "id", "idEstado", "nombre"]);
  assert.equal((await api.http("GET", "/admin/usuarios/directorio", cliente)).http, 403);
});

test("admin: lista usuarios y roles sin exponer hashes", async () => {
  const r = await api.http("GET", "/admin/usuarios", admin);
  assert.equal(r.http, 200);
  assert.equal(r.roles.map((x) => x.codigo).join(), "admin,cliente,estudiante,empleado");
  assert.ok(!JSON.stringify(r).includes("argon2"));
});

test("admin: crea usuarios con cualquier rol; documento y correo repetidos → 409; contraseña corta → 400", async () => {
  const empleadoNuevo = await api.http("POST", "/admin/usuarios", admin, usuario({ idRol: 4 }));
  assert.equal(empleadoNuevo.http, 201);
  assert.equal(empleadoNuevo.usuario.rol, "empleado");
  const adminNuevo = await api.http("POST", "/admin/usuarios", admin, usuario({ idRol: 1 }));
  assert.equal(adminNuevo.usuario.rol, "admin");
  assert.equal((await api.http("POST", "/admin/usuarios", admin, usuario({ correo: CUENTAS.cliente }))).http, 409);
  assert.equal((await api.http("POST", "/admin/usuarios", admin, usuario({ numeroDocumento: "1020456783", tipoDocumento: "CC" }))).http, 409);
  assert.equal((await api.http("POST", "/admin/usuarios", admin, usuario({ password: "corta" }))).http, 400);
  assert.equal((await api.http("POST", "/admin/usuarios", admin, usuario({ idRol: 99 }))).http, 400);
});

test("admin: cambiar rol — estudiante pide colegio y curso del mismo colegio; los demás roles los limpian", async () => {
  const base = { nombre: "Mariana Isabel Cárdenas", correo: CUENTAS.cliente };
  assert.equal((await api.http("PATCH", "/admin/usuarios/3", admin, { ...base, idRol: 3 })).http, 400);
  assert.equal((await api.http("PATCH", "/admin/usuarios/3", admin, { ...base, idRol: 3, idColegio: 1, idCurso: 3 })).http, 400, "curso de otro colegio");
  const est = await api.http("PATCH", "/admin/usuarios/3", admin, { ...base, idRol: 3, idColegio: 2, idCurso: 3 });
  assert.equal(est.http, 200);
  assert.equal(est.usuario.rol, "estudiante");
  const emp = await api.http("PATCH", "/admin/usuarios/3", admin, { ...base, idRol: 4, idColegio: 2, idCurso: 3 });
  assert.equal(emp.usuario.rol, "empleado");
  assert.equal(emp.usuario.idColegio, null);
  assert.equal(emp.usuario.idCurso, null);
  await api.http("PATCH", "/admin/usuarios/3", admin, { ...base, idRol: 2 });
});

test("admin: un admin no puede cambiarse su propio rol; correo repetido, rol inexistente, 404 e id inválido", async () => {
  assert.equal((await api.http("PATCH", "/admin/usuarios/4", admin, { nombre: "Diego", correo: CUENTAS.admin, idRol: 2 })).http, 400);
  assert.equal((await api.http("PATCH", "/admin/usuarios/1", admin, { nombre: "Camila", correo: CUENTAS.admin, idRol: 3, idColegio: 1, idCurso: 1 })).http, 409);
  assert.equal((await api.http("PATCH", "/admin/usuarios/1", admin, { nombre: "Camila", correo: "c@example.com", idRol: 99 })).http, 400);
  assert.equal((await api.http("PATCH", "/admin/usuarios/999", admin, { nombre: "Nadie", correo: "n@example.com", idRol: 2 })).http, 404);
  assert.equal((await api.http("PATCH", "/admin/usuarios/abc", admin, {})).http, 400);
});

test("el rol se lee de la base de datos en cada petición: un admin degradado o inactivado pierde el acceso al instante", async () => {
  const creado = await api.http("POST", "/admin/usuarios", admin, usuario({ idRol: 1, password: "ClaveSegura1" }));
  const tokenNuevoAdmin = await api.login(creado.usuario.correo, "ClaveSegura1");
  assert.equal((await api.http("GET", "/admin/usuarios", tokenNuevoAdmin)).http, 200);
  await api.filas("UPDATE usuarios SET id_rol_usuario = 2 WHERE id_usuario = ?", [creado.usuario.id]);
  assert.equal((await api.http("GET", "/admin/usuarios", tokenNuevoAdmin)).http, 403, "degradado");
  await api.filas("UPDATE usuarios SET id_rol_usuario = 1, id_estado_usuario = 3 WHERE id_usuario = ?", [creado.usuario.id]);
  assert.equal((await api.http("GET", "/admin/usuarios", tokenNuevoAdmin)).http, 403, "bloqueado");
});

test("el token de un cliente que fue ascendido a admin ya sirve sin volver a iniciar sesión", async () => {
  const creado = await api.http("POST", "/admin/usuarios", admin, usuario({ idRol: 2, password: "ClaveSegura1" }));
  const token = await api.login(creado.usuario.correo, "ClaveSegura1");
  assert.equal((await api.http("GET", "/admin/usuarios", token)).http, 403);
  await api.filas("UPDATE usuarios SET id_rol_usuario = 1 WHERE id_usuario = ?", [creado.usuario.id]);
  assert.equal((await api.http("GET", "/admin/usuarios", token)).http, 200);
});
