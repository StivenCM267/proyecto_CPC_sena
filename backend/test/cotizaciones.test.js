const test = require("node:test");
const assert = require("node:assert/strict");
const { iniciar, CUENTAS } = require("./helpers");

let api, admin;
test.before(async () => { api = await iniciar(); admin = await api.login(CUENTAS.admin); });
test.after(async () => { await api.cerrar(); });

const calcular = (cuerpo) => api.http("POST", "/cotizaciones/calcular", null, cuerpo);

test("cotizar es público y el servidor calcula todo: ejemplo $1.039.500", async () => {
  const r = await calcular({ items: [{ id: 2, quantity: 2 }], code: "PROM11" });
  assert.equal(r.http, 200);
  assert.deepEqual([r.subtotal, r.discount, r.tax, r.total], [1100000, 110000, 49500, 1039500]);
  assert.equal(r.taxRate, 0.05);
  assert.equal(r.rate, 0.1);
  assert.equal(r.items[0].price, 550000);
});

test("el código no distingue mayúsculas ni espacios; sin código no hay descuento", async () => {
  const a = await calcular({ items: [{ id: 2, quantity: 1 }], code: "  cpc2026 " });
  assert.equal(a.code, "CPC2026");
  assert.equal(a.discount, 27500);
  const b = await calcular({ items: [{ id: 1, quantity: 2 }, { id: 3, quantity: 2 }] });
  assert.equal(b.discount, 0);
  assert.equal(b.code, "");
});

test("precios, totales o porcentajes enviados por el cliente se IGNORAN (regla 4.1)", async () => {
  const r = await calcular({ items: [{ id: 2, quantity: 1, price: 1, total: 1 }], total: 5, subtotal: 5, discount: 999999, rate: 1, taxRate: 0 });
  assert.equal(r.http, 200);
  assert.equal(r.items[0].price, 550000);
  assert.equal(r.total, 577500);
});

test("el descuento repartido por línea suma exacto el descuento total", async () => {
  const r = await calcular({ items: [{ id: 1, quantity: 3 }, { id: 3, quantity: 1 }, { id: 4, quantity: 7 }], code: "PROM11" });
  const suma = Math.round(r.items.reduce((s, i) => s + i.discount, 0) * 100) / 100;
  assert.equal(suma, r.discount);
});

test("errores: código inválido, sin servicios, repetido, cantidades fuera de rango, inexistente y 51 servicios", async () => {
  const caso = async (cuerpo, estado, texto) => {
    const r = await calcular(cuerpo);
    assert.equal(r.http, estado, JSON.stringify(cuerpo).slice(0, 60));
    if (texto) assert.match(r.mensaje, texto);
  };
  await caso({ items: [{ id: 2, quantity: 1 }], code: "NOEXISTE" }, 400, /Código de descuento inválido/);
  await caso({ items: [] }, 400);
  await caso({}, 400);
  await caso({ items: [{ id: 2, quantity: 1 }, { id: 2, quantity: 1 }] }, 400, /repetido/);
  for (const quantity of [0, -1, 1000, 1.5, "abc"]) await caso({ items: [{ id: 2, quantity }] }, 400);
  await caso({ items: [{ id: 999, quantity: 1 }] }, 400, /no existe/);
  await caso({ items: [{ id: "1; DROP TABLE usuarios", quantity: 1 }] }, 400);
  await caso({ items: Array.from({ length: 51 }, (_, i) => ({ id: i + 1, quantity: 1 })) }, 400);
  assert.ok(Number(await api.escalar("SELECT COUNT(*) FROM usuarios")) > 0);
});

test("un plan no se cotiza por más cupos de los disponibles (409) y cotizar NO descuenta cupos", async () => {
  const antes = await api.escalar("SELECT cupos_plan FROM items_plan WHERE id_item = 2");
  assert.equal((await calcular({ items: [{ id: 2, quantity: Number(antes) + 1 }] })).http, 409);
  assert.equal((await calcular({ items: [{ id: 2, quantity: Number(antes) }] })).http, 200);
  assert.equal(await api.escalar("SELECT cupos_plan FROM items_plan WHERE id_item = 2"), antes);
});

test("un servicio inactivo no se puede cotizar (regla 4.5)", async () => {
  await api.http("PATCH", "/admin/catalogos/catalogo_items/9", admin, { estado_item: "inactivo" });
  const r = await calcular({ items: [{ id: 9, quantity: 1 }] });
  assert.equal(r.http, 400);
  assert.match(r.mensaje, /no está disponible/);
});

test("códigos: un código inactivo deja de servir y cambiar su porcentaje se aplica de inmediato", async () => {
  await api.http("PATCH", "/admin/catalogos/codigos_descuento/1", admin, { estado_codigo: "inactivo" });
  assert.equal((await calcular({ items: [{ id: 2, quantity: 1 }], code: "PROM11" })).http, 400);
  await api.http("PATCH", "/admin/catalogos/codigos_descuento/2", admin, { porcentaje_descuento: 0.2 });
  assert.equal((await calcular({ items: [{ id: 2, quantity: 1 }], code: "CPC2026" })).discount, 110000);
});
