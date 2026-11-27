const test = require("node:test");
const assert = require("node:assert/strict");
const { iniciar, CUENTAS } = require("./helpers");

let api;
test.before(async () => { api = await iniciar(); });
test.after(async () => { await api.cerrar(); });

test("login: después de 10 intentos FALLIDOS seguidos se bloquea (429) y los exitosos no cuentan", async () => {
  process.env.NODE_ENV = "development"; // el límite está apagado solo en las pruebas normales
  try {
    for (let i = 0; i < 3; i++) {
      assert.equal((await api.http("POST", "/auth/login", null, { correo: CUENTAS.admin, password: "Cpc2026*Demo" })).http, 200);
    }
    for (let i = 0; i < 10; i++) {
      assert.equal((await api.http("POST", "/auth/login", null, { correo: CUENTAS.admin, password: "mala-clave-1" })).http, 401);
    }
    const bloqueado = await api.http("POST", "/auth/login", null, { correo: CUENTAS.admin, password: "mala-clave-1" });
    assert.equal(bloqueado.http, 429);
    assert.match(bloqueado.mensaje, /Demasiados intentos/);
  } finally {
    process.env.NODE_ENV = "test";
  }
});

test("contacto y newsletter: máximo 5 envíos seguidos por IP", async () => {
  process.env.NODE_ENV = "development";
  try {
    const mensaje = { name: "Ana Prueba", email: "ana@example.com", subject: "Consulta", message: "Hola, quiero información de los planes." };
    const estados = [];
    for (let i = 0; i < 6; i++) estados.push((await api.http("POST", "/contacto", null, mensaje)).http);
    assert.deepEqual(estados, [201, 201, 201, 201, 201, 429]);
  } finally {
    process.env.NODE_ENV = "test";
  }
});
