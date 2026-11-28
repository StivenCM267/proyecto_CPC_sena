const test = require("node:test");
const assert = require("node:assert/strict");
const { iniciar, CUENTAS, FUTURO, hoyColombia } = require("./helpers");

let api, A, E, M, C; // admin, empleado, cliente (Mariana), estudiante (Camila)
test.before(async () => {
  api = await iniciar();
  [A, E, M, C] = await Promise.all([CUENTAS.admin, CUENTAS.empleado, CUENTAS.cliente, CUENTAS.estudiante].map((c) => api.login(c)));
});
test.after(async () => { await api.cerrar(); });

const http = (...args) => api.http(...args);
const esperar = (r, estado, texto) => {
  assert.equal(r.http, estado, `${r.http} ${r.mensaje ?? ""}`);
  if (texto) assert.match(r.mensaje, texto);
};
const cupos = async (id) => Number(await api.escalar("SELECT cupos_plan FROM items_plan WHERE id_item = ?", [id]));
const cuenta = async (tabla) => Number(await api.escalar(`SELECT COUNT(*) FROM ${tabla}`));
const fila = async (consulta, parametros) => (await api.filas(consulta, parametros))[0];
const reservar = (token, cuerpo) => http("POST", "/ventas", token, { date: FUTURO, ...cuerpo });
const panel = async () => http("GET", "/admin/catalogos", A);

let venta1; // la reserva principal de las pruebas de abonos

test("lecturas: el panel y el portal salen de MySQL (cada cliente ve solo lo suyo)", async () => {
  for (const token of [A, E]) {
    const m = await http("GET", "/admin/catalogos", token);
    assert.deepEqual(["cotizaciones", "detalles_ventas", "ventas", "reservas", "abonos", "boletas"].map((t) => m[t].length), [1, 7, 1, 7, 2, 1]);
  }
  const m = await panel();
  assert.equal(m.ventas[0].fecha_venta, "2026-08-06 11:24:17");
  assert.equal(m.reservas[0].fecha_inicio_reserva, "2026-09-10");
  assert.equal(typeof m.cotizaciones[0].total_cotizacion, "number");
  const camila = await http("GET", "/portal", C);
  assert.equal(camila.ventas.length, 1);
  assert.equal(camila.boletas.length, 1);
  assert.ok(camila.destinos.length && camila.catalogo_items.length && camila.metodos_pagos.length && camila.estados_ventas.length, "trae el catálogo para mostrar nombres");
  assert.equal(camila.usuario.correo, CUENTAS.estudiante);
  assert.equal(camila.usuario.idColegio, 1);
  assert.equal(camila.usuario.passwordHash, undefined);
  const mariana = await http("GET", "/portal", M);
  assert.equal(mariana.ventas.length, 0);
  assert.equal(mariana.cotizaciones.length, 0);
  esperar(await http("GET", "/portal"), 401);
});

test("reservar: sin sesión → 401; con sesión se crea todo junto y se descuentan los cupos", async () => {
  esperar(await http("POST", "/ventas", null, { items: [{ id: 2, quantity: 1 }], date: FUTURO }), 401);
  const c0 = await cupos(2);
  const calculo = await http("POST", "/cotizaciones/calcular", null, { items: [{ id: 2, quantity: 2 }, { id: 1, quantity: 1 }], code: "PROM11" });
  const r = await reservar(M, { items: [{ id: 2, quantity: 2 }, { id: 1, quantity: 1 }], code: "prom11", paymentMode: "abono", paymentMethod: "PSE", total: 1, price: 1 });
  esperar(r, 201);
  venta1 = r;
  assert.equal(r.total, calculo.total, "el total lo calcula el servidor");
  assert.equal(r.kind, "booking");
  assert.equal(r.status, "pendiente");
  assert.equal(r.pricing.paymentPreference.requestedAmount, Math.round(calculo.total * 0.3));
  assert.equal(await cupos(2), c0 - 2);
  const cot = await fila("SELECT estado_cotizacion, porcentaje_impuesto_cotizacion, codigo_descuento_cotizacion, DATE_FORMAT(fecha_viaje_cotizacion, '%Y-%m-%d') AS f FROM cotizaciones WHERE id_cotizacion = (SELECT id_cotizacion_venta FROM ventas WHERE id_venta = ?)", [r.id]);
  assert.deepEqual([cot.estado_cotizacion, cot.porcentaje_impuesto_cotizacion, cot.codigo_descuento_cotizacion, cot.f], ["confirmado", 5, "PROM11", FUTURO]);
  assert.equal(await api.escalar("SELECT ROUND(SUM(descuento_detalle), 2) FROM detalles_ventas WHERE id_cotizacion_detalle = (SELECT id_cotizacion_venta FROM ventas WHERE id_venta = ?)", [r.id]), calculo.discount);
  const v = await fila("SELECT id_estado_venta, id_metodo_pago_venta, preferencia_pago_venta FROM ventas WHERE id_venta = ?", [r.id]);
  assert.deepEqual([v.id_estado_venta, v.id_metodo_pago_venta, v.preferencia_pago_venta], [1, 3, "abono"]);
  assert.equal(Number(await api.escalar("SELECT COUNT(*) FROM reservas WHERE estado_reserva = 'confirmada' AND id_detalle_venta_reserva IN (SELECT id_detalle_venta FROM detalles_ventas WHERE id_cotizacion_detalle = (SELECT id_cotizacion_venta FROM ventas WHERE id_venta = ?))", [r.id])), 2);
});

test("reservar: la fecha debe ser futura y real (regla 6.2)", async () => {
  for (const date of ["2020-01-01", hoyColombia(), "2027-02-31", "mañana"]) {
    esperar(await reservar(M, { items: [{ id: 1, quantity: 1 }], date }), 400, /fecha futura/);
  }
});

test("reservar es todo o nada: si falla un método de pago o faltan cupos no queda NADA guardado", async () => {
  const antes = [await cuenta("cotizaciones"), await cuenta("detalles_ventas"), await cuenta("ventas"), await cupos(2)];
  esperar(await reservar(M, { items: [{ id: 2, quantity: 1 }], paymentMethod: "NOEXISTE" }), 400, /Método de pago/);
  esperar(await reservar(M, { items: [{ id: 2, quantity: 500 }] }), 409, /No hay cupos/);
  assert.deepEqual([await cuenta("cotizaciones"), await cuenta("detalles_ventas"), await cuenta("ventas"), await cupos(2)], antes);
});

test("la venta guarda el colegio solo si quien compra es estudiante (regla 6.9)", async () => {
  const est = await reservar(C, { items: [{ id: 3, quantity: 1 }] });
  assert.equal(await api.escalar("SELECT id_colegio_venta FROM ventas WHERE id_venta = ?", [est.id]), 1);
  const cli = await reservar(M, { items: [{ id: 3, quantity: 1 }] });
  assert.equal(await api.escalar("SELECT id_colegio_venta FROM ventas WHERE id_venta = ?", [cli.id]), null);
});

test("cotización guardada: requiere sesión, queda abierta, y al reservarla el PRECIO SE CONGELA", async () => {
  esperar(await http("POST", "/cotizaciones", null, { items: [{ id: 2, quantity: 1 }] }), 401);
  const ventasAntes = await cuenta("ventas");
  const guardada = await http("POST", "/cotizaciones", M, { items: [{ id: 2, quantity: 1 }], code: "CPC2026" });
  esperar(guardada, 201);
  assert.equal(guardada.kind, "quote");
  assert.equal(await api.escalar("SELECT estado_cotizacion FROM cotizaciones WHERE id_cotizacion = ?", [guardada.id]), "abierto");
  assert.equal(await cuenta("ventas"), ventasAntes, "guardar no crea venta");
  const c0 = await cupos(2);
  await http("PATCH", "/admin/catalogos/catalogo_items/2", A, { precio_base_item: 999999 });
  const r = await http("POST", "/ventas", M, { cotizacionId: guardada.id, date: FUTURO });
  esperar(r, 201);
  assert.equal(r.total, guardada.total, "conserva el total de la cotización aunque el catálogo subió");
  assert.equal(await cupos(2), c0 - 1);
  await http("PATCH", "/admin/catalogos/catalogo_items/2", A, { precio_base_item: 550000 });
  assert.equal(await api.escalar("SELECT estado_cotizacion FROM cotizaciones WHERE id_cotizacion = ?", [guardada.id]), "confirmado");
  esperar(await http("POST", "/ventas", M, { cotizacionId: guardada.id, date: FUTURO }), 409, /ya fue reservada/);
});

test("cotización de otro cliente: no se reserva (404) salvo el personal, que reserva a nombre del cliente", async () => {
  const ajena = await http("POST", "/cotizaciones", M, { items: [{ id: 3, quantity: 1 }] });
  esperar(await http("POST", "/ventas", C, { cotizacionId: ajena.id, date: FUTURO }), 404);
  const r = await http("POST", "/ventas", E, { cotizacionId: ajena.id, date: FUTURO });
  esperar(r, 201);
  assert.equal(await api.escalar("SELECT id_usuario_venta FROM ventas WHERE id_venta = ?", [r.id]), 3);
});

test("una cotización con un servicio que ya se inactivó no se reserva (regla 3.5)", async () => {
  const q = await http("POST", "/cotizaciones", M, { items: [{ id: 9, quantity: 1 }] });
  await http("PATCH", "/admin/catalogos/catalogo_items/9", A, { estado_item: "inactivo" });
  esperar(await http("POST", "/ventas", M, { cotizacionId: q.id, date: FUTURO }), 409, /ya no está disponible/);
});

test("abonos: el estado se calcula solo (Pendiente → Parcial → Pagada) y guarda quién los registró", async () => {
  const total = venta1.total;
  const estado = async () => Number(await api.escalar("SELECT id_estado_venta FROM ventas WHERE id_venta = ?", [venta1.id]));
  const abono = (token, cuerpo) => http("POST", `/admin/ventas/${venta1.id}/abonos`, token, cuerpo);
  const a1 = await abono(E, { valor_abono: 100000 });
  esperar(a1, 201);
  assert.equal(await estado(), 2);
  assert.equal(await api.escalar("SELECT id_usuario_abono FROM abonos WHERE id_abono = ?", [a1.id]), 5, "quedó registrado el empleado");
  esperar(await abono(E, { valor_abono: total }), 400, /supera el saldo/);
  for (const valor of [0, -5, "abc"]) esperar(await abono(E, { valor_abono: valor }), 400);
  esperar(await abono(E, { valor_abono: 1000, fecha_abono: "2099-01-01" }), 400, /futura/);
  esperar(await abono(M, { valor_abono: 1000 }), 403);
  esperar(await http("POST", "/admin/ventas/9999/abonos", E, { valor_abono: 1000 }), 404);
  esperar(await abono(E, { valor_abono: Math.round((total - 100000) * 100) / 100 }), 201);
  assert.equal(await estado(), 3);
  esperar(await abono(E, { valor_abono: 1 }), 400);
  esperar(await http("PUT", `/admin/ventas/${venta1.id}`, A, { id_estado_venta: 1 }), 404);
});

test("cancelar: no con abonos; el dueño o el personal sí; los cupos vuelven y las reservas se cancelan", async () => {
  esperar(await http("POST", `/ventas/${venta1.id}/cancelar`, M), 409, /abonos/);
  const c0 = await cupos(2);
  const v = await reservar(M, { items: [{ id: 2, quantity: 3 }] });
  assert.equal(await cupos(2), c0 - 3);
  esperar(await http("POST", `/ventas/${v.id}/cancelar`, C), 404);
  esperar(await http("POST", `/ventas/${v.id}/cancelar`, M), 200);
  assert.equal(await cupos(2), c0);
  assert.equal(await api.escalar("SELECT id_estado_venta FROM ventas WHERE id_venta = ?", [v.id]), 4);
  assert.equal(Number(await api.escalar("SELECT COUNT(*) FROM reservas r JOIN detalles_ventas d ON d.id_detalle_venta = r.id_detalle_venta_reserva WHERE d.id_cotizacion_detalle = (SELECT id_cotizacion_venta FROM ventas WHERE id_venta = ?) AND r.estado_reserva <> 'cancelada'", [v.id])), 0);
  esperar(await http("POST", `/ventas/${v.id}/cancelar`, M), 409, /ya está cancelada/);
  esperar(await http("POST", `/admin/ventas/${v.id}/abonos`, E, { valor_abono: 1000 }), 409, /cancelada/);
  esperar(await http("POST", `/admin/ventas/${v.id}/lineas`, E, { id: 1, quantity: 1 }), 409, /cancelada/);
  const otra = await reservar(M, { items: [{ id: 1, quantity: 1 }] });
  esperar(await http("POST", `/ventas/${otra.id}/cancelar`, E), 200);
});

test("ajustes por el personal: totales con IVA 5 %, precio y descuento solo del admin, límites por línea", async () => {
  const v = await reservar(M, { items: [{ id: 1, quantity: 2 }], code: "PROM11" });
  esperar(await http("POST", `/admin/ventas/${v.id}/lineas`, E, { id: 3, quantity: 2 }), 201);
  let m = await panel();
  const cot = m.cotizaciones.find((c) => c.id_cotizacion === m.ventas.find((x) => x.id_venta === v.id).id_cotizacion_venta);
  const lineas = m.detalles_ventas.filter((d) => d.id_cotizacion_detalle === cot.id_cotizacion);
  assert.equal(lineas.length, 2);
  const sub = lineas.reduce((s, d) => s + d.cantidad_detalle * d.precio_unitario_detalle, 0);
  assert.equal(cot.subtotal_cotizacion, sub);
  assert.equal(cot.impuesto_cotizacion, Math.round((sub - cot.descuento_cotizacion) * 0.05 * 100) / 100);
  const idDetalle = lineas.find((d) => d.id_item_detalle === 3).id_detalle_venta;
  const linea = (token, cuerpo) => http("PATCH", `/admin/ventas/${v.id}/lineas/${idDetalle}`, token, cuerpo);
  esperar(await linea(E, { quantity: 3, price: 1 }), 403, /administrador/);
  esperar(await linea(E, { discount: 5000 }), 403, /administrador/);
  esperar(await linea(E, { quantity: 3, note: "Con vegetariano" }), 200);
  esperar(await linea(A, { price: 100000, discount: 20000 }), 200);
  esperar(await linea(A, { discount: 99999999 }), 400, /no puede ser mayor/);
  for (const quantity of [0, -1, 1.5, 1000]) esperar(await linea(A, { quantity }), 400);
  esperar(await http("POST", `/admin/ventas/${v.id}/lineas`, A, { id: 3, quantity: 1 }), 400, /ya está en la venta/);
  esperar(await http("POST", `/admin/ventas/${v.id}/lineas`, A, { id: 9, quantity: 1 }), 400, /no está disponible/);
  esperar(await http("POST", `/admin/ventas/${v.id}/lineas`, M, { id: 4, quantity: 1 }), 403);
});

test("ajustes y cupos: subir/bajar/quitar un plan mueve solo la diferencia; quitar el último servicio cancela la venta", async () => {
  const v = await reservar(M, { items: [{ id: 2, quantity: 1 }] });
  const c = await cupos(2);
  const m = await panel();
  const idCot = m.ventas.find((x) => x.id_venta === v.id).id_cotizacion_venta;
  const plan = m.detalles_ventas.find((d) => d.id_cotizacion_detalle === idCot).id_detalle_venta;
  const ruta = `/admin/ventas/${v.id}/lineas/${plan}`;
  esperar(await http("PATCH", ruta, E, { quantity: 4 }), 200);
  assert.equal(await cupos(2), c - 3);
  esperar(await http("PATCH", ruta, E, { quantity: 2 }), 200);
  assert.equal(await cupos(2), c - 1);
  esperar(await http("PATCH", ruta, E, { quantity: 900 }), 409, /No hay cupos/);
  assert.equal(await cupos(2), c - 1);
  const hotel = await http("POST", `/admin/ventas/${v.id}/lineas`, E, { id: 4, quantity: 1 });
  esperar(hotel, 201);
  esperar(await http("DELETE", ruta, E), 200);
  assert.equal(await cupos(2), c + 1, "quitar el plan devuelve sus cupos");
  assert.equal(Number(await api.escalar("SELECT COUNT(*) FROM reservas WHERE id_detalle_venta_reserva = ?", [plan])), 0, "su reserva desaparece");
  const resto = (await panel()).detalles_ventas.filter((d) => d.id_cotizacion_detalle === idCot);
  const cancelada = await http("DELETE", `/admin/ventas/${v.id}/lineas/${resto[0].id_detalle_venta}`, E);
  esperar(cancelada, 200);
  assert.equal(cancelada.cancelada, true);
  assert.equal(await api.escalar("SELECT id_estado_venta FROM ventas WHERE id_venta = ?", [v.id]), 4);
});

test("venta antigua con IVA 19 %: al ajustarla conserva SU porcentaje (regla 4.15); el total no baja de lo abonado", async () => {
  const m = await panel();
  const linea = m.detalles_ventas.find((d) => d.id_cotizacion_detalle === 1 && d.id_item_detalle === 1);
  esperar(await http("PATCH", `/admin/ventas/1/lineas/${linea.id_detalle_venta}`, A, { quantity: linea.cantidad_detalle + 1 }), 200);
  const c1 = (await panel()).cotizaciones.find((c) => c.id_cotizacion === 1);
  assert.equal(c1.porcentaje_impuesto_cotizacion, 19);
  assert.equal(c1.impuesto_cotizacion, Math.round((c1.subtotal_cotizacion - c1.descuento_cotizacion) * 0.19 * 100) / 100);
  assert.equal(await api.escalar("SELECT id_estado_venta FROM ventas WHERE id_venta = 1"), 2, "pasó de Pagada a Parcial");
  esperar(await http("PATCH", `/admin/ventas/1/lineas/${linea.id_detalle_venta}`, A, { quantity: 1 }), 400, /menor que los abonos/);
  esperar(await http("DELETE", `/admin/ventas/1/lineas/${linea.id_detalle_venta}`, A), 400, /menor que los abonos/);
});

test("boletas: mayúsculas, sin repetidos, formato válido y cada usuario ve solo las suyas", async () => {
  const r = await http("POST", "/boletas", M, { code: " cpc-2026-000999 " });
  esperar(r, 201);
  assert.equal(await api.escalar("SELECT num_boleta FROM boletas WHERE id_boleta = 2"), "CPC-2026-000999");
  esperar(await http("POST", "/boletas", C, { code: "CPC-2026-000999" }), 409, /ya existe/);
  for (const code of ["abc", "a".repeat(41), "CPC 2026", "CPC_2026!"]) esperar(await http("POST", "/boletas", M, { code }), 400);
  assert.equal((await http("GET", "/portal", M)).boletas.length, 1);
});

test("cupos en carrera: 24 reservas simultáneas por 5 cupos → exactamente 5 se concretan", async () => {
  await http("PATCH", "/admin/catalogos/catalogo_items/13", A, { ext_cupos_plan: 5 });
  const tokens = [M, C, E, A];
  const resultados = await Promise.all(Array.from({ length: 24 }, (_, i) => reservar(tokens[i % 4], { items: [{ id: 13, quantity: 1 }] })));
  const por = (estado) => resultados.filter((r) => r.http === estado).length;
  assert.equal(por(201), 5);
  assert.equal(por(409), 19);
  assert.equal(resultados.filter((r) => ![201, 409].includes(r.http)).length, 0, "ninguna falló con error 500");
  assert.equal(await cupos(13), 0);
  assert.match(resultados.find((r) => r.http === 409).mensaje, /No hay cupos/);
});

test("cancelaciones y reservas a la vez: cupos + ventas vivas siempre suman los cupos originales", async () => {
  const vivas = async () => Number(await api.escalar("SELECT COUNT(*) FROM detalles_ventas d JOIN ventas v ON v.id_cotizacion_venta = d.id_cotizacion_detalle WHERE d.id_item_detalle = 13 AND v.id_estado_venta <> 4"));
  const ventas = (await api.filas("SELECT v.id_venta FROM ventas v JOIN detalles_ventas d ON d.id_cotizacion_detalle = v.id_cotizacion_venta WHERE d.id_item_detalle = 13 LIMIT 3")).map((f) => f.id_venta);
  const mezcla = await Promise.all([...ventas.map((id) => http("POST", `/ventas/${id}/cancelar`, A)), ...Array.from({ length: 6 }, () => reservar(M, { items: [{ id: 13, quantity: 1 }] }))]);
  assert.equal(mezcla.filter((r) => r.http >= 500).length, 0);
  assert.equal((await cupos(13)) + (await vivas()), 5);
});
