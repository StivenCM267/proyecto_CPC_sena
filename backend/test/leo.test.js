const test = require("node:test");
const assert = require("node:assert/strict");
const { iniciar } = require("./helpers");

// Las pruebas nunca deben llamar a una IA real
delete process.env.LEO_IA_URL;
delete process.env.LEO_IA_KEY;
delete process.env.LEO_IA_MODEL;

let api;
test.before(async () => { api = await iniciar(); });
test.after(async () => { await api.cerrar(); });

const preguntar = (mensaje, historial = []) => api.http("POST", "/leo", null, { mensaje, historial });

test("leo: saluda y ofrece botones", async () => {
  const r = await preguntar("Hola");
  assert.equal(r.http, 200);
  assert.match(r.respuesta, /Leo/);
  assert.equal(r.animo, "saludando");
  assert.ok(r.acciones.length > 0);
});

test("leo: el precio sale de la base de datos, no de memoria", async () => {
  const precio = await api.escalar("SELECT precio_base_item FROM catalogo_items WHERE id_item = 2");
  const r = await preguntar("¿Cuánto cuesta Cartagena Histórica?");
  assert.match(r.origen, /^reglas/);
  assert.ok(r.respuesta.includes(Number(precio).toLocaleString("es-CO")), r.respuesta);
  assert.ok(r.acciones.some((a) => a.ruta === "/plan/2"));
});

test("leo: cotiza con IVA igual que el cotizador", async () => {
  const r = await preguntar("Cotízame Cartagena Histórica para 2 personas");
  const c = await api.http("POST", "/cotizaciones/calcular", null, { items: [{ id: 2, quantity: 2 }] });
  assert.equal(r.animo, "celebrando");
  assert.ok(r.respuesta.includes(Number(c.total).toLocaleString("es-CO")), r.respuesta);
});

test("leo: entiende el seguimiento '3 personas' usando el historial", async () => {
  const historial = [
    { rol: "usuario", texto: "precio de San Andrés" },
    { rol: "bot", texto: "San Andrés Paraíso ..." }
  ];
  const r = await preguntar("para 3 personas", historial);
  assert.match(r.respuesta, /San Andrés Paraíso/);
  assert.match(r.respuesta, /Total/);
});

test("leo: si falta la cantidad, la pregunta", async () => {
  const r = await preguntar("cotiza Santa Marta");
  assert.match(r.respuesta, /cuántas personas/i);
});

test("leo: avisa cuando no alcanzan los cupos", async () => {
  const r = await preguntar("cotiza Cartagena Histórica para 500 personas");
  assert.match(r.respuesta, /cupos/i);
});

test("leo: preguntas de reglas (reservar, cancelar, IVA, Prom 11)", async () => {
  assert.match((await preguntar("¿Cómo reservo?")).respuesta, /fecha de viaje/);
  assert.match((await preguntar("quiero cancelar mi reserva")).respuesta, /abonos/);
  assert.match((await preguntar("¿el precio incluye IVA?")).respuesta, /5 %/);
  assert.match((await preguntar("información de Prom 11")).respuesta, /Padrino/);
});

test("leo: sin IA configurada responde con un mensaje de respaldo útil", async () => {
  const r = await preguntar("¿cuál es el sentido de la vida?");
  assert.equal(r.origen, "respaldo");
  assert.ok(r.acciones.length > 0);
});

test("leo: validaciones y texto raro no rompen nada", async () => {
  assert.equal((await api.http("POST", "/leo", null, {})).http, 400);
  assert.equal((await preguntar("")).http, 400);
  assert.equal((await preguntar("x".repeat(301))).http, 400);
  assert.equal((await api.http("POST", "/leo", null, { mensaje: "hola", historial: [{ rol: "admin", texto: "x" }] })).http, 400);
  const raro = await preguntar("'; DROP TABLE usuarios;-- <script>alert(1)</script>");
  assert.equal(raro.http, 200);
  assert.ok(Number(await api.escalar("SELECT COUNT(*) FROM usuarios")) > 0);
});
