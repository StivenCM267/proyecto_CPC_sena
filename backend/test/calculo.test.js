const test = require("node:test");
const assert = require("node:assert/strict");
const { calcular, repartirDescuento, totalesDe, dinero } = require("../src/cotizaciones/calculo");
const { IVA } = require("../src/config/negocio");

test("el IVA vigente es 5 %", () => assert.equal(IVA, 0.05));

test("ejemplo de REGLAS_DE_NEGOCIO.md: 2 planes de $550.000 con 10 % de descuento", () => {
  const r = calcular([{ precio: 550000, cantidad: 2 }], 0.1);
  assert.deepEqual([r.subtotal, r.descuento, r.impuesto, r.total], [1100000, 110000, 49500, 1039500]);
});

test("sin descuento y con varias líneas", () => {
  const r = calcular([{ precio: 180000, cantidad: 2 }, { precio: 120000, cantidad: 2 }]);
  assert.equal(r.subtotal, 600000);
  assert.equal(r.descuento, 0);
  assert.equal(r.impuesto, 30000);
  assert.equal(r.total, 630000);
});

test("redondea a 2 decimales en cada paso (regla 4.11)", () => {
  assert.equal(dinero(10.005), 10.01);
  const r = calcular([{ precio: 33.33, cantidad: 3 }], 0.07);
  assert.equal(r.subtotal, 99.99);
  assert.equal(r.descuento, 7);
  assert.equal(r.impuesto, 4.65);
  assert.equal(r.total, 97.64);
});

test("el descuento repartido por línea suma EXACTO el descuento total (regla 5.5)", () => {
  let semilla = 7;
  const azar = (n) => ((semilla = (semilla * 1103515245 + 12345) & 0x7fffffff) % n);
  for (let i = 0; i < 1000; i++) {
    const lineas = Array.from({ length: 1 + azar(8) }, () => ({ precio: 1000 + azar(900000) + azar(100) / 100, cantidad: 1 + azar(9) }));
    const r = calcular(lineas, [0, 0.05, 0.1, 0.15, 0.333][azar(5)]);
    const suma = dinero(r.lineas.reduce((s, l) => s + l.descuento, 0));
    assert.equal(suma, r.descuento);
  }
});

test("repartirDescuento: sin líneas o con subtotal 0 no falla", () => {
  assert.deepEqual(repartirDescuento([], 0, 0), []);
  assert.deepEqual(repartirDescuento([0, 0], 0, 0), [0, 0]);
});

test("totalesDe usa el IVA propio de la cotización (regla 4.15): una venta de 2026 con 19 %", () => {
  const t19 = totalesDe([{ cantidad: 1, precio: 1000, descuento: 0 }], 19);
  const t5 = totalesDe([{ cantidad: 1, precio: 1000, descuento: 0 }], 5);
  assert.equal(t19.impuesto, 190);
  assert.equal(t5.impuesto, 50);
});
