// Pagos con Mercado Pago. NO se llama a Mercado Pago de verdad: fetch se reemplaza solo para api.mercadopago.com.
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { iniciar, CUENTAS, FUTURO } = require("./helpers");

let api, M, C, A; // cliente (Mariana), estudiante (Camila), admin
const llamadasMP = []; // lo que el servidor le pidió a "Mercado Pago"
const pagosMP = new Map(); // payment_id → pago simulado
const fetchReal = global.fetch;

test.before(async () => {
  process.env.MP_ACCESS_TOKEN = "TEST-token-de-prueba";
  process.env.FRONTEND_URL = "http://localhost:5173";
  delete process.env.MP_WEBHOOK_SECRET;
  delete process.env.MP_NOTIFICATION_URL;
  delete process.env.MP_AUTO_RETURN;

  global.fetch = async (url, opciones = {}) => {
    const u = String(url);
    if (!u.startsWith("https://api.mercadopago.com")) return fetchReal(url, opciones);
    const cuerpo = opciones.body ? JSON.parse(opciones.body) : null;
    llamadasMP.push({ url: u, metodo: opciones.method, cuerpo, autorizacion: opciones.headers?.Authorization });
    const json = (estado, datos) => new Response(JSON.stringify(datos), { status: estado, headers: { "Content-Type": "application/json" } });
    if (u.endsWith("/checkout/preferences")) {
      return json(201, { id: "999-pref", init_point: "https://mp.test/checkout/PROD", sandbox_init_point: "https://mp.test/checkout/SANDBOX" });
    }
    const id = u.split("/v1/payments/")[1];
    return pagosMP.has(id) ? json(200, pagosMP.get(id)) : json(404, { message: "Payment not found" });
  };

  api = await iniciar();
  [M, C, A] = await Promise.all([CUENTAS.cliente, CUENTAS.estudiante, CUENTAS.admin].map((c) => api.login(c)));
});
test.after(async () => {
  global.fetch = fetchReal;
  await api.cerrar();
});

const http = (...args) => api.http(...args);
let seq = 5000;
// Registra en el "Mercado Pago" falso un pago de la venta indicada
const pago = (idVenta, monto, extra = {}) => {
  const id = String(++seq);
  pagosMP.set(id, { id: Number(id), status: "approved", status_detail: "accredited", transaction_amount: monto, currency_id: "COP", external_reference: `CPC-V${idVenta}`, ...extra });
  return id;
};
const reservar = async (token, modo = "abono") => {
  const r = await http("POST", "/ventas", token, { items: [{ id: 2, quantity: 1 }], date: FUTURO, paymentMode: modo, paymentMethod: "Mercado Pago" });
  assert.equal(r.http, 201, r.mensaje);
  return r; // plan de $550.000 + IVA 5 % = $577.500
};
const abonos = (idVenta) => api.filas("SELECT valor_abono FROM abonos WHERE id_venta_abono = ?", [idVenta]);
const estadoVenta = (idVenta) => api.escalar("SELECT id_estado_venta FROM ventas WHERE id_venta = ?", [idVenta]);

let venta;

test("el método 'Mercado Pago' existe en el catálogo público", async () => {
  const c = await http("GET", "/catalogo/publico");
  assert.ok(c.metodos_pagos.some((m) => m.nombre_metodo === "Mercado Pago"));
});

test("crear enlace: exige sesión y valida el cuerpo", async () => {
  assert.equal((await http("POST", "/pagos/mercadopago/preferencia", null, { ventaId: 1 })).http, 401);
  assert.equal((await http("POST", "/pagos/mercadopago/preferencia", M, {})).http, 400);
  assert.equal((await http("POST", "/pagos/mercadopago/preferencia", M, { ventaId: 1, modo: "gratis" })).http, 400);
  assert.equal(llamadasMP.length, 0, "ninguna petición inválida llegó a Mercado Pago");
});

test("crear enlace: el servidor calcula el monto (30 %), ignora el que mande el cliente y arma la preferencia", async () => {
  venta = await reservar(M, "abono");
  assert.equal(venta.total, 577500);
  const r = await http("POST", "/pagos/mercadopago/preferencia", M, { ventaId: venta.id, monto: 1, modo: "abono" }); // monto se ignora
  assert.equal(r.http, 201, r.mensaje);
  assert.equal(r.monto, 173250);
  assert.equal(r.urlPago, "https://mp.test/checkout/PROD");
  assert.equal(r.modo, "abono");

  const mp = llamadasMP.at(-1);
  assert.equal(mp.autorizacion, "Bearer TEST-token-de-prueba");
  assert.equal(mp.cuerpo.external_reference, `CPC-V${venta.id}`);
  assert.deepEqual([mp.cuerpo.items[0].unit_price, mp.cuerpo.items[0].currency_id, mp.cuerpo.items[0].quantity], [173250, "COP", 1]);
  assert.equal(mp.cuerpo.back_urls.success, "http://localhost:5173/pago/resultado");
  assert.equal(mp.cuerpo.auto_return, undefined, "sin MP_AUTO_RETURN no se pide retorno automático");
  assert.equal(mp.cuerpo.notification_url, undefined, "sin MP_NOTIFICATION_URL no hay webhook");
});

test("crear enlace: por defecto usa la preferencia de la reserva; 'saldo' cobra todo lo pendiente", async () => {
  assert.equal((await http("POST", "/pagos/mercadopago/preferencia", M, { ventaId: venta.id })).monto, 173250, "eligió abono");
  assert.equal((await http("POST", "/pagos/mercadopago/preferencia", M, { ventaId: venta.id, modo: "saldo" })).monto, 577500);
});

test("crear enlace: solo el dueño (otro usuario → 404, ni el admin)", async () => {
  assert.equal((await http("POST", "/pagos/mercadopago/preferencia", C, { ventaId: venta.id })).http, 404);
  assert.equal((await http("POST", "/pagos/mercadopago/preferencia", M, { ventaId: 999999 })).http, 404);
});

test("modo sandbox, retorno automático y webhook salen del .env", async () => {
  Object.assign(process.env, { MP_SANDBOX: "true", MP_AUTO_RETURN: "true", MP_NOTIFICATION_URL: "https://mi-tunel.example.com/" });
  try {
    const r = await http("POST", "/pagos/mercadopago/preferencia", M, { ventaId: venta.id });
    assert.equal(r.urlPago, "https://mp.test/checkout/SANDBOX");
    const mp = llamadasMP.at(-1).cuerpo;
    assert.equal(mp.auto_return, "approved");
    assert.equal(mp.notification_url, "https://mi-tunel.example.com/api/pagos/mercadopago/webhook");
  } finally {
    for (const k of ["MP_SANDBOX", "MP_AUTO_RETURN", "MP_NOTIFICATION_URL"]) delete process.env[k];
  }
});

test("sin MP_ACCESS_TOKEN el servidor lo dice claro (503) y no rompe", async () => {
  const guardado = process.env.MP_ACCESS_TOKEN;
  delete process.env.MP_ACCESS_TOKEN;
  try {
    const r = await http("POST", "/pagos/mercadopago/preferencia", M, { ventaId: venta.id });
    assert.equal(r.http, 503);
    assert.match(r.mensaje, /MP_ACCESS_TOKEN/);
  } finally {
    process.env.MP_ACCESS_TOKEN = guardado;
  }
});

test("confirmar: valida el id y exige sesión", async () => {
  assert.equal((await http("POST", "/pagos/mercadopago/confirmar", null, { paymentId: "123456" })).http, 401);
  assert.equal((await http("POST", "/pagos/mercadopago/confirmar", M, { paymentId: "abc" })).http, 400);
  assert.equal((await http("POST", "/pagos/mercadopago/confirmar", M, {})).http, 400);
  assert.equal((await http("POST", "/pagos/mercadopago/confirmar", M, { paymentId: "98765432" })).http, 404, "Mercado Pago no conoce ese pago");
});

test("confirmar: un pago APROBADO se vuelve abono y la venta pasa a Parcial", async () => {
  const id = pago(venta.id, 173250);
  const r = await http("POST", "/pagos/mercadopago/confirmar", M, { paymentId: id });
  assert.equal(r.http, 200, r.mensaje);
  assert.deepEqual([r.aplicado, r.yaRegistrado, r.estado, r.saldo, r.estadoVenta], [true, false, "approved", 404250, "parcial"]);
  assert.deepEqual((await abonos(venta.id)).map((a) => a.valor_abono), [173250]);
  assert.equal(await estadoVenta(venta.id), 2);
  assert.equal(await api.escalar("SELECT id_usuario_abono FROM abonos WHERE id_venta_abono = ?", [venta.id]), await api.escalar("SELECT id_usuario_venta FROM ventas WHERE id_venta = ?", [venta.id]));
  assert.equal(await api.escalar("SELECT COUNT(*) FROM pagos_mercadopago WHERE payment_id_mp = ?", [id]), 1);

  // el mismo pago otra vez (recargar la página de resultado) NO crea otro abono
  const otra = await http("POST", "/pagos/mercadopago/confirmar", M, { paymentId: id });
  assert.deepEqual([otra.http, otra.aplicado, otra.yaRegistrado, otra.saldo], [200, false, true, 404250]);
  assert.equal((await abonos(venta.id)).length, 1);
});

test("confirmar: el mismo pago confirmado 6 veces a la vez crea UN solo abono", async () => {
  const v = await reservar(M, "total");
  const id = pago(v.id, 577500);
  const resultados = await Promise.all(Array.from({ length: 6 }, () => http("POST", "/pagos/mercadopago/confirmar", M, { paymentId: id })));
  assert.ok(resultados.every((r) => r.http === 200));
  assert.equal(resultados.filter((r) => r.aplicado).length, 1);
  assert.equal((await abonos(v.id)).length, 1);
  assert.equal(await estadoVenta(v.id), 3, "pagada completa");
  // ya pagada: no se puede crear otro enlace
  assert.equal((await http("POST", "/pagos/mercadopago/preferencia", M, { ventaId: v.id })).http, 409);
});

test("confirmar: pagar el saldo deja la venta Pagada", async () => {
  const id = pago(venta.id, 404250);
  const r = await http("POST", "/pagos/mercadopago/confirmar", M, { paymentId: id });
  assert.deepEqual([r.aplicado, r.saldo, r.estadoVenta], [true, 0, "pagada"]);
  assert.equal(await estadoVenta(venta.id), 3);
  assert.equal((await abonos(venta.id)).length, 2);
});

test("confirmar: rechazado, pendiente o en proceso NO registran nada", async () => {
  const v = await reservar(M);
  for (const [status, detalle] of [["rejected", "cc_rejected_other_reason"], ["pending", "pending_waiting_payment"], ["in_process", "pending_contingency"]]) {
    const r = await http("POST", "/pagos/mercadopago/confirmar", M, { paymentId: pago(v.id, 173250, { status, status_detail: detalle }) });
    assert.equal(r.http, 200);
    assert.deepEqual([r.aplicado, r.estado, r.detalle], [false, status, detalle]);
  }
  assert.equal((await abonos(v.id)).length, 0);
  assert.equal(await estadoVenta(v.id), 1, "sigue pendiente");
});

test("confirmar: pagos ajenos, mal referenciados o en otra moneda se rechazan", async () => {
  const v = await reservar(M);
  assert.equal((await http("POST", "/pagos/mercadopago/confirmar", C, { paymentId: pago(v.id, 173250) })).http, 404, "pago de la reserva de otro usuario");
  assert.equal((await http("POST", "/pagos/mercadopago/confirmar", M, { paymentId: pago(v.id, 173250, { external_reference: "OTRA-TIENDA-7" }) })).http, 400);
  assert.equal((await http("POST", "/pagos/mercadopago/confirmar", M, { paymentId: pago(v.id, 173250, { currency_id: "USD" }) })).http, 400);
  assert.equal((await http("POST", "/pagos/mercadopago/confirmar", M, { paymentId: pago(99999, 173250) })).http, 404, "venta inexistente");
  assert.equal((await abonos(v.id)).length, 0);
});

test("confirmar: un pago mayor al saldo no se registra (409) y una venta cancelada tampoco", async () => {
  const v = await reservar(M);
  const r = await http("POST", "/pagos/mercadopago/confirmar", M, { paymentId: pago(v.id, 600000) });
  assert.equal(r.http, 409);
  assert.match(r.mensaje, /número de pago/);
  assert.equal((await abonos(v.id)).length, 0);

  assert.equal((await http("POST", `/ventas/${v.id}/cancelar`, M)).http, 200);
  assert.equal((await http("POST", "/pagos/mercadopago/confirmar", M, { paymentId: pago(v.id, 173250) })).http, 409);
  assert.equal((await http("POST", "/pagos/mercadopago/preferencia", M, { ventaId: v.id })).http, 409);
  assert.equal((await abonos(v.id)).length, 0);
});

test("un pago aprobado impide cancelar la reserva (regla 10.2: con abonos no se cancela)", async () => {
  const v = await reservar(M);
  await http("POST", "/pagos/mercadopago/confirmar", M, { paymentId: pago(v.id, 173250) });
  assert.equal((await http("POST", `/ventas/${v.id}/cancelar`, M)).http, 409);
});

test("webhook: público, registra el pago aprobado y es idempotente con el regreso del cliente", async () => {
  const v = await reservar(M);
  const id = pago(v.id, 173250);
  const aviso = { type: "payment", data: { id } };
  const r = await http("POST", "/pagos/mercadopago/webhook", null, aviso);
  assert.deepEqual([r.http, r.ok, r.aplicado], [200, true, true]);
  assert.deepEqual((await abonos(v.id)).map((a) => a.valor_abono), [173250]);
  // el abono lo "registra" el dueño de la venta (nadie inició sesión en el webhook)
  assert.equal(await api.escalar("SELECT id_usuario_abono FROM abonos WHERE id_venta_abono = ?", [v.id]), await api.escalar("SELECT id_usuario_venta FROM ventas WHERE id_venta = ?", [v.id]));

  assert.equal((await http("POST", "/pagos/mercadopago/webhook", null, aviso)).aplicado, false, "el aviso repetido no suma otra vez");
  assert.equal((await http("POST", "/pagos/mercadopago/confirmar", M, { paymentId: id })).yaRegistrado, true);
  assert.equal((await abonos(v.id)).length, 1);
});

test("webhook: avisos que no sirven se responden 200 (para que Mercado Pago no reintente) sin registrar nada", async () => {
  const antes = Number(await api.escalar("SELECT COUNT(*) FROM abonos"));
  for (const aviso of [{}, { type: "merchant_order", data: { id: "123456" } }, { type: "payment", data: { id: "no-numerico" } }, { type: "payment", data: { id: "123456" } }]) {
    const r = await http("POST", "/pagos/mercadopago/webhook", null, aviso);
    assert.equal(r.http, 200, JSON.stringify(aviso));
    assert.equal(r.aplicado, undefined);
  }
  // pago de otra tienda
  const ajeno = pago(1, 1000, { external_reference: "tienda-ajena-1" });
  assert.equal((await http("POST", "/pagos/mercadopago/webhook", null, { type: "payment", data: { id: ajeno } })).http, 200);
  assert.equal(Number(await api.escalar("SELECT COUNT(*) FROM abonos")), antes);
});

test("webhook con MP_WEBHOOK_SECRET: exige la firma x-signature de Mercado Pago", async () => {
  process.env.MP_WEBHOOK_SECRET = "secreto-de-prueba";
  try {
    const v = await reservar(M);
    const id = pago(v.id, 173250);
    const aviso = { type: "payment", data: { id } };
    const enviar = (cabeceras) => fetchReal(`${api.base}/pagos/mercadopago/webhook?data.id=${id}`, { method: "POST", headers: { "Content-Type": "application/json", ...cabeceras }, body: JSON.stringify(aviso) });

    assert.equal((await enviar({})).status, 401, "sin firma");
    assert.equal((await enviar({ "x-signature": "ts=1,v1=00" , "x-request-id": "r1" })).status, 401, "firma falsa");
    assert.equal((await abonos(v.id)).length, 0);

    const ts = "1700000000";
    const v1 = crypto.createHmac("sha256", "secreto-de-prueba").update(`id:${id};request-id:req-1;ts:${ts};`).digest("hex");
    const buena = await enviar({ "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": "req-1" });
    assert.equal(buena.status, 200);
    assert.equal((await abonos(v.id)).length, 1);
  } finally {
    delete process.env.MP_WEBHOOK_SECRET;
  }
});

test("si Mercado Pago falla (5xx) el webhook responde 5xx para que lo reintente", async () => {
  const guardado = global.fetch;
  global.fetch = async (url, o) => (String(url).startsWith("https://api.mercadopago.com") ? new Response("{}", { status: 500 }) : guardado(url, o));
  try {
    assert.equal((await http("POST", "/pagos/mercadopago/webhook", null, { type: "payment", data: { id: "424242" } })).http, 502);
    assert.equal((await http("POST", "/pagos/mercadopago/confirmar", M, { paymentId: "424242" })).http, 502);
  } finally {
    global.fetch = guardado;
  }
});
