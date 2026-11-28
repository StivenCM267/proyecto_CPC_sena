const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const { iniciar, CUENTAS } = require("./helpers");

let api;
test.before(async () => { api = await iniciar(); });
test.after(async () => { await api.cerrar(); });

const registro = (extra = {}) => ({
  nombre: "Laura Gómez", correo: "laura@example.com", telefono: "", tipoDocumento: "CC",
  numeroDocumento: "1090123456", password: "MiClave2026", ...extra
});

test("registro: crea un cliente, guarda la contraseña como hash argon2id y nunca en texto", async () => {
  const r = await api.http("POST", "/auth/registro", null, registro());
  assert.equal(r.http, 201);
  assert.equal(r.usuario.rol, "cliente");
  assert.equal(r.usuario.correo, "laura@example.com");
  assert.equal(r.usuario.passwordHash, undefined, "nunca se devuelve el hash");
  const hash = await api.escalar("SELECT contrasena_usuario FROM usuarios WHERE correo_usuario = 'laura@example.com'");
  assert.match(hash, /^\$argon2id\$v=19\$m=65536,t=3,p=4\$/);
  assert.ok(!hash.includes("MiClave2026"));
});

test("registro con colegio y curso queda como estudiante y guarda su colegio", async () => {
  const r = await api.http("POST", "/auth/registro", null, registro({ correo: "pedro@example.com", numeroDocumento: "1002999888", tipoDocumento: "TI", idColegio: 2, idCurso: 3 }));
  assert.equal(r.http, 201);
  assert.equal(r.usuario.rol, "estudiante");
  assert.equal(r.usuario.idColegio, 2);
});

test("el rol NO se puede elegir al registrarse (se ignora)", async () => {
  const r = await api.http("POST", "/auth/registro", null, registro({ correo: "h@example.com", numeroDocumento: "8888888", rol: "admin", idRol: 1 }));
  assert.equal(r.http, 201);
  assert.equal(r.usuario.rol, "cliente");
});

test("registro: correo y documento repetidos → 409", async () => {
  assert.equal((await api.http("POST", "/auth/registro", null, registro({ numeroDocumento: "5555555" }))).http, 409);
  const doc = await api.http("POST", "/auth/registro", null, registro({ correo: "otra@example.com" }));
  assert.equal(doc.http, 409);
  assert.match(doc.mensaje, /documento/);
});

test("registro: validaciones (contraseña corta, correo inválido, curso de otro colegio, colegio sin curso)", async () => {
  const caso = (extra) => api.http("POST", "/auth/registro", null, registro({ correo: `x${Math.random()}@example.com`.replace("0.", ""), numeroDocumento: String(Math.floor(Math.random() * 1e9)), ...extra }));
  assert.equal((await caso({ password: "corta" })).http, 400);
  assert.equal((await caso({ correo: "no-es-correo" })).http, 400);
  assert.equal((await caso({ tipoDocumento: "XX" })).http, 400);
  assert.equal((await caso({ idColegio: 1, idCurso: 3 })).http, 400);
  assert.equal((await caso({ idColegio: 1 })).http, 400);
});

test("login: devuelve un JWT HS256 con sub y rol, y los datos del usuario sin el hash", async () => {
  const r = await api.http("POST", "/auth/login", null, { correo: "Diego.Pena@example.com", password: "Cpc2026*Demo" });
  assert.equal(r.http, 200);
  const datos = jwt.verify(r.token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  assert.equal(datos.sub, "4");
  assert.equal(datos.rol, "admin");
  assert.equal(datos.exp - datos.iat, 7200, "dura 2 horas");
  assert.equal(r.usuario.passwordHash, undefined);
  assert.ok(r.usuario.permisos.usuarios.includes("editar"));
});

test("login: contraseña incorrecta y correo inexistente dan el MISMO mensaje (no revela cuentas)", async () => {
  const mala = await api.http("POST", "/auth/login", null, { correo: CUENTAS.admin, password: "incorrecta123" });
  const nadie = await api.http("POST", "/auth/login", null, { correo: "nadie@example.com", password: "incorrecta123" });
  assert.equal(mala.http, 401);
  assert.equal(nadie.http, 401);
  assert.equal(mala.mensaje, nadie.mensaje);
  assert.equal(mala.mensaje, "Correo o contraseña incorrectos");
  assert.equal((await api.http("POST", "/auth/login", null, { correo: CUENTAS.admin })).http, 400);
});

test("login: un usuario inactivo o bloqueado no entra", async () => {
  await api.filas("UPDATE usuarios SET id_estado_usuario = 3 WHERE correo_usuario = ?", [CUENTAS.cliente]);
  assert.equal((await api.http("POST", "/auth/login", null, { correo: CUENTAS.cliente, password: "Cpc2026*Demo" })).http, 401);
  await api.filas("UPDATE usuarios SET id_estado_usuario = 1 WHERE correo_usuario = ?", [CUENTAS.cliente]);
});

test("/me: con token válido responde; sin token, con token falso o vencido → 401", async () => {
  const token = await api.login(CUENTAS.estudiante);
  const ok = await api.http("GET", "/auth/me", token);
  assert.equal(ok.http, 200);
  assert.equal(ok.usuario.rol, "estudiante");
  assert.equal((await api.http("GET", "/auth/me")).http, 401);
  assert.equal((await api.http("GET", "/auth/me", "abc.def.ghi")).http, 401);
  const alterado = token.slice(0, -3) + (token.endsWith("aaa") ? "bbb" : "aaa");
  assert.equal((await api.http("GET", "/auth/me", alterado)).http, 401, "firma alterada");
  const vencido = jwt.sign({ rol: "admin" }, process.env.JWT_SECRET, { subject: "4", expiresIn: -10, algorithm: "HS256" });
  assert.equal((await api.http("GET", "/auth/me", vencido)).http, 401, "token vencido");
  const sinFirma = jwt.sign({ rol: "admin" }, "", { subject: "4", algorithm: "none" });
  assert.equal((await api.http("GET", "/auth/me", sinFirma)).http, 401, "algoritmo none");
});

test("JSON roto → 400 con mensaje claro; ruta inexistente → 404", async () => {
  const r = await fetch(api.base + "/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{roto" });
  assert.equal(r.status, 400);
  assert.equal((await api.http("GET", "/no-existe")).http, 404);
});

test("Mi cuenta: cambiar el teléfono", async () => {
  const token = await api.login(CUENTAS.cliente);
  const r = await api.http("PATCH", "/auth/me", token, { telefono: "3009998877" });
  assert.equal(r.http, 200);
  assert.equal(r.usuario.telefono, "3009998877");
  assert.equal(await api.escalar("SELECT telefono_usuario FROM usuarios WHERE correo_usuario = ?", [CUENTAS.cliente]), "3009998877");
});

test("Mi cuenta: cambiar el correo exige la contraseña actual y que no esté repetido", async () => {
  const token = await api.login(CUENTAS.cliente);
  assert.equal((await api.http("PATCH", "/auth/me", token, { correo: "nuevo@example.com" })).http, 400);
  const mala = await api.http("PATCH", "/auth/me", token, { correo: "nuevo@example.com", contrasenaActual: "incorrecta1" });
  assert.equal(mala.http, 400, "una contraseña mala NO es 401 (no debe cerrar la sesión)");
  assert.equal((await api.http("PATCH", "/auth/me", token, { correo: CUENTAS.admin, contrasenaActual: "Cpc2026*Demo" })).http, 409);
  const ok = await api.http("PATCH", "/auth/me", token, { correo: "Nuevo@Example.com", contrasenaActual: "Cpc2026*Demo" });
  assert.equal(ok.http, 200);
  assert.equal(ok.usuario.correo, "nuevo@example.com");
  assert.equal((await api.http("PATCH", "/auth/me", token, {})).http, 400);
  await api.login("nuevo@example.com");
});

test("Mi cuenta: cambiar la contraseña (pide la actual, mínimo 8, distinta) y la nueva sirve para entrar", async () => {
  const token = await api.login(CUENTAS.estudiante);
  const peticion = (cuerpo) => api.http("PATCH", "/auth/password", token, cuerpo);
  assert.equal((await peticion({ contrasenaActual: "incorrecta1", contrasenaNueva: "NuevaClave2026" })).http, 400);
  assert.equal((await peticion({ contrasenaActual: "Cpc2026*Demo", contrasenaNueva: "corta" })).http, 400);
  assert.equal((await peticion({ contrasenaActual: "Cpc2026*Demo", contrasenaNueva: "Cpc2026*Demo" })).http, 400);
  assert.equal((await peticion({ contrasenaActual: "Cpc2026*Demo", contrasenaNueva: "NuevaClave2026" })).http, 200);
  assert.equal((await api.http("POST", "/auth/login", null, { correo: CUENTAS.estudiante, password: "Cpc2026*Demo" })).http, 401, "la vieja ya no sirve");
  assert.equal((await api.http("POST", "/auth/login", null, { correo: CUENTAS.estudiante, password: "NuevaClave2026" })).http, 200);
  assert.equal((await api.http("PATCH", "/auth/password", null, {})).http, 401, "sin sesión");
});
