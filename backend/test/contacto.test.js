const test = require("node:test");
const assert = require("node:assert/strict");
const { iniciar, CUENTAS } = require("./helpers");

let api;
test.before(async () => { api = await iniciar(); });
test.after(async () => { await api.cerrar(); });

const mensaje = (extra = {}) => ({ name: "Ana Prueba", email: "Ana@Example.com", subject: "Consulta general", message: "Hola, quiero información sobre los planes.", ...extra });

test("contacto: se guarda en MySQL sin pedir cuenta", async () => {
  const r = await api.http("POST", "/contacto", null, mensaje());
  assert.equal(r.http, 201);
  assert.match(r.mensaje, /Recibimos tu mensaje/);
  const [fila] = await api.filas("SELECT * FROM mensajes_contacto");
  assert.equal(fila.correo_mensaje, "ana@example.com");
  assert.equal(fila.asunto_mensaje, "Consulta general");
});

test("contacto: validaciones (nombre, correo, asunto, mensaje corto o larguísimo)", async () => {
  for (const extra of [{ name: "A" }, { email: "x" }, { subject: "" }, { message: "corto" }, { message: "x".repeat(2001) }]) {
    assert.equal((await api.http("POST", "/contacto", null, mensaje(extra))).http, 400, JSON.stringify(extra).slice(0, 40));
  }
  assert.equal((await api.http("POST", "/contacto", null, {})).http, 400);
});

test("contacto: el texto se guarda tal cual (no se ejecuta como SQL ni como HTML)", async () => {
  const peligro = "'); DROP TABLE usuarios;-- <script>alert(1)</script> más texto";
  assert.equal((await api.http("POST", "/contacto", null, mensaje({ message: peligro }))).http, 201);
  assert.equal(await api.escalar("SELECT texto_mensaje FROM mensajes_contacto ORDER BY id_mensaje DESC LIMIT 1"), peligro);
  assert.ok(Number(await api.escalar("SELECT COUNT(*) FROM usuarios")) > 0);
});

test("newsletter: se suscribe, el mismo correo no se duplica y no se revela quién ya estaba", async () => {
  const a = await api.http("POST", "/newsletter", null, { name: "Ana", email: "ANA@example.com" });
  const b = await api.http("POST", "/newsletter", null, { email: "ana@example.com" });
  assert.equal(a.http, 201);
  assert.equal(b.http, 201);
  assert.equal(a.mensaje, b.mensaje);
  assert.equal(Number(await api.escalar("SELECT COUNT(*) FROM suscriptores_newsletter")), 1);
  assert.equal((await api.http("POST", "/newsletter", null, { email: "no-es-correo" })).http, 400);
});

test("panel: el admin ve mensajes y suscriptores; el empleado solo los mensajes; el cliente nada", async () => {
  const admin = await api.http("GET", "/admin/catalogos", await api.login(CUENTAS.admin));
  assert.ok(admin.mensajes_contacto.length >= 2);
  assert.equal(admin.suscriptores_newsletter.length, 1);
  assert.match(admin.mensajes_contacto[0].fecha_mensaje, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  const empleado = await api.http("GET", "/admin/catalogos", await api.login(CUENTAS.empleado));
  assert.ok(empleado.mensajes_contacto.length >= 2);
  assert.equal(empleado.suscriptores_newsletter, undefined);
  assert.equal((await api.http("GET", "/admin/catalogos", await api.login(CUENTAS.cliente))).http, 403);
});
