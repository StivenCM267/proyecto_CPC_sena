const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { iniciar, CUENTAS } = require("./helpers");
const { bandejaPruebas } = require("../src/config/correo");

let api;
test.before(async () => { api = await iniciar(); });
test.after(async () => { await api.cerrar(); });
test.beforeEach(() => { bandejaPruebas.length = 0; });

const pedir = (correo) => api.http("POST", "/auth/olvide-password", null, { correo });
const restablecer = (token, contrasenaNueva = "NuevaClave2026") =>
  api.http("POST", "/auth/restablecer-password", null, { token, contrasenaNueva });
const tokenDelCorreo = (correo) => {
  const mensaje = bandejaPruebas.find((m) => m.para === correo && /Restablece/.test(m.asunto));
  return mensaje?.texto.match(/token=([a-f0-9]{64})/)?.[1];
};
// Deja el último enlace del usuario "viejo" para poder pedir otro sin esperar el minuto de espera
const envejecerSolicitudes = () =>
  api.filas("UPDATE recuperaciones_password SET fecha_recuperacion = DATE_SUB(NOW(), INTERVAL 5 MINUTE)");

test("olvidé mi contraseña: envía un enlace con token y guarda solo su hash", async () => {
  const r = await pedir(CUENTAS.cliente);
  assert.equal(r.http, 200);
  assert.equal(bandejaPruebas.length, 1);
  const token = tokenDelCorreo(CUENTAS.cliente);
  assert.match(token, /^[a-f0-9]{64}$/);
  assert.match(bandejaPruebas[0].texto, /http:\/\/localhost:5173\/restablecer-contrasena\?token=/);
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  const guardado = await api.filas("SELECT token_hash_recuperacion AS h FROM recuperaciones_password");
  assert.deepEqual(guardado.map((f) => f.h), [hash], "se guarda el hash, nunca el token");
  assert.ok(!JSON.stringify(guardado).includes(token));
  await api.filas("DELETE FROM recuperaciones_password");
});

test("un correo que no existe recibe LA MISMA respuesta y no se envía nada", async () => {
  const existe = await pedir(CUENTAS.empleado);
  await envejecerSolicitudes();
  bandejaPruebas.length = 0;
  const noExiste = await pedir("nadie@example.com");
  assert.equal(noExiste.http, 200);
  assert.equal(noExiste.mensaje, existe.mensaje, "no revela qué correos están registrados");
  assert.equal(bandejaPruebas.length, 0);
  await api.filas("DELETE FROM recuperaciones_password");
});

test("correo con formato inválido → 400", async () => {
  assert.equal((await pedir("no-es-correo")).http, 400);
  assert.equal((await api.http("POST", "/auth/olvide-password", null, {})).http, 400);
});

test("pedir el enlace varias veces seguidas solo envía un correo", async () => {
  await api.filas("DELETE FROM recuperaciones_password");
  await pedir(CUENTAS.cliente);
  await pedir(CUENTAS.cliente);
  await pedir(CUENTAS.cliente);
  assert.equal(bandejaPruebas.filter((m) => m.para === CUENTAS.cliente).length, 1);
  await api.filas("DELETE FROM recuperaciones_password");
});

test("una cuenta inactiva no recibe enlace", async () => {
  await api.filas("UPDATE usuarios SET id_estado_usuario = 2 WHERE correo_usuario = ?", [CUENTAS.estudiante]);
  const r = await pedir(CUENTAS.estudiante);
  assert.equal(r.http, 200);
  assert.equal(bandejaPruebas.length, 0);
  await api.filas("UPDATE usuarios SET id_estado_usuario = 1 WHERE correo_usuario = ?", [CUENTAS.estudiante]);
});

test("restablecer: cambia la contraseña, la anterior deja de servir y se avisa por correo", async () => {
  await api.filas("DELETE FROM recuperaciones_password");
  await pedir(CUENTAS.cliente);
  const token = tokenDelCorreo(CUENTAS.cliente);
  const r = await restablecer(token);
  assert.equal(r.http, 200);

  const vieja = await api.http("POST", "/auth/login", null, { correo: CUENTAS.cliente, password: "Cpc2026*Demo" });
  assert.equal(vieja.http, 401);
  const nueva = await api.http("POST", "/auth/login", null, { correo: CUENTAS.cliente, password: "NuevaClave2026" });
  assert.equal(nueva.http, 200);

  const hash = await api.escalar("SELECT contrasena_usuario FROM usuarios WHERE correo_usuario = ?", [CUENTAS.cliente]);
  assert.match(hash, /^\$argon2id\$/);
  assert.ok(bandejaPruebas.some((m) => /contraseña fue cambiada/.test(m.asunto) && m.para === CUENTAS.cliente));
});

test("el enlace se usa UNA sola vez", async () => {
  await api.filas("DELETE FROM recuperaciones_password");
  await pedir(CUENTAS.empleado);
  const token = tokenDelCorreo(CUENTAS.empleado);
  assert.equal((await restablecer(token, "PrimeraClave2026")).http, 200);
  const segunda = await restablecer(token, "SegundaClave2026");
  assert.equal(segunda.http, 400);
  assert.match(segunda.mensaje, /no es válido o ya venció/);
  const sigue = await api.http("POST", "/auth/login", null, { correo: CUENTAS.empleado, password: "PrimeraClave2026" });
  assert.equal(sigue.http, 200);
});

test("un enlace vencido (más de 30 minutos) no sirve", async () => {
  await api.filas("DELETE FROM recuperaciones_password");
  await pedir(CUENTAS.admin);
  const token = tokenDelCorreo(CUENTAS.admin);
  await api.filas("UPDATE recuperaciones_password SET expira_recuperacion = DATE_SUB(NOW(), INTERVAL 1 MINUTE)");
  assert.equal((await restablecer(token)).http, 400);
  const sigue = await api.http("POST", "/auth/login", null, { correo: CUENTAS.admin, password: "Cpc2026*Demo" });
  assert.equal(sigue.http, 200, "la contraseña no cambió");
});

test("el enlace dura 30 minutos", async () => {
  await api.filas("DELETE FROM recuperaciones_password");
  await pedir(CUENTAS.admin);
  const minutos = await api.escalar("SELECT TIMESTAMPDIFF(MINUTE, NOW(), expira_recuperacion) FROM recuperaciones_password");
  assert.ok(minutos >= 29 && minutos <= 30, `vigencia: ${minutos} min`);
});

test("tokens inventados o mal formados → 400", async () => {
  assert.equal((await restablecer(crypto.randomBytes(32).toString("hex"))).http, 400);
  assert.equal((await restablecer("abc")).http, 400);
  assert.equal((await restablecer("' OR 1=1 --")).http, 400);
  assert.equal((await api.http("POST", "/auth/restablecer-password", null, { contrasenaNueva: "NuevaClave2026" })).http, 400);
});

test("la contraseña nueva debe tener mínimo 8 caracteres y el enlace no se gasta si es inválida", async () => {
  await api.filas("DELETE FROM recuperaciones_password");
  await pedir(CUENTAS.estudiante);
  const token = tokenDelCorreo(CUENTAS.estudiante);
  assert.equal((await restablecer(token, "corta")).http, 400);
  assert.equal((await restablecer(token, "ClaveValida2026")).http, 200, "el enlace seguía vigente");
});

test("al restablecer, los otros enlaces pendientes de la cuenta dejan de servir", async () => {
  await api.filas("DELETE FROM recuperaciones_password");
  await pedir(CUENTAS.cliente);
  const primero = tokenDelCorreo(CUENTAS.cliente);
  await envejecerSolicitudes();
  bandejaPruebas.length = 0;
  await pedir(CUENTAS.cliente);
  const segundo = tokenDelCorreo(CUENTAS.cliente);
  assert.notEqual(primero, segundo);
  assert.equal((await restablecer(segundo, "ClaveFinal2026")).http, 200);
  assert.equal((await restablecer(primero, "ClaveOtra2026")).http, 400);
});

test("el correo no deja pasar HTML en el nombre del usuario", async () => {
  await api.filas("DELETE FROM recuperaciones_password");
  await api.filas("UPDATE usuarios SET nombres_usuario = ? WHERE correo_usuario = ?", ["<script>alert(1)</script> Mariana", CUENTAS.cliente]);
  await pedir(CUENTAS.cliente);
  const html = bandejaPruebas.find((m) => m.para === CUENTAS.cliente).html;
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("&lt;script&gt;"));
});
