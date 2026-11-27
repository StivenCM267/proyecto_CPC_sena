const pool = require("../config/db");

// `cx` es la conexión de la transacción (o el pool para lecturas sueltas).
const fecha = (col) => `DATE_FORMAT(${col}, '%Y-%m-%d')`;
const fechaHora = (col) => `DATE_FORMAT(${col}, '%Y-%m-%d %H:%i:%s')`;

/* ---------------- Lectura de tablas (panel y portal) ---------------- */
// Mismas columnas que usa el panel. `dueno` filtra lo que ve un cliente (solo lo suyo).
const TABLAS = {
  cotizaciones: {
    select: `SELECT id_cotizacion, id_usuario_cotizacion, id_destino_principal_cotizacion, estado_cotizacion,
      porcentaje_impuesto_cotizacion, codigo_descuento_cotizacion, ${fecha("fecha_viaje_cotizacion")} AS fecha_viaje_cotizacion,
      subtotal_cotizacion, descuento_cotizacion, impuesto_cotizacion, total_cotizacion,
      ${fechaHora("fecha_creacion_cotizacion")} AS fecha_creacion_cotizacion FROM cotizaciones`,
    dueno: "id_usuario_cotizacion = ?",
    orden: "id_cotizacion"
  },
  detalles_ventas: {
    select: `SELECT id_detalle_venta, id_cotizacion_detalle, id_item_detalle, cantidad_detalle, precio_unitario_detalle,
      descuento_detalle, observaciones_detalle, ${fechaHora("fecha_agregado_detalle")} AS fecha_agregado_detalle FROM detalles_ventas`,
    dueno: "id_cotizacion_detalle IN (SELECT id_cotizacion FROM cotizaciones WHERE id_usuario_cotizacion = ?)",
    orden: "id_detalle_venta"
  },
  ventas: {
    select: `SELECT id_venta, id_cotizacion_venta, ${fechaHora("fecha_venta")} AS fecha_venta, id_usuario_venta,
      id_metodo_pago_venta, id_estado_venta, id_colegio_venta, preferencia_pago_venta FROM ventas`,
    dueno: "id_usuario_venta = ?",
    orden: "id_venta"
  },
  reservas: {
    select: `SELECT id_reserva, id_detalle_venta_reserva, ${fecha("fecha_inicio_reserva")} AS fecha_inicio_reserva,
      ${fecha("fecha_fin_reserva")} AS fecha_fin_reserva, estado_reserva FROM reservas`,
    dueno: `id_detalle_venta_reserva IN (SELECT d.id_detalle_venta FROM detalles_ventas d
      JOIN cotizaciones c ON c.id_cotizacion = d.id_cotizacion_detalle WHERE c.id_usuario_cotizacion = ?)`,
    orden: "id_reserva"
  },
  abonos: {
    select: `SELECT id_abono, id_venta_abono, valor_abono, ${fechaHora("fecha_abono")} AS fecha_abono, id_usuario_abono FROM abonos`,
    dueno: "id_venta_abono IN (SELECT id_venta FROM ventas WHERE id_usuario_venta = ?)",
    orden: "id_abono"
  },
  boletas: {
    select: "SELECT id_boleta, num_boleta, id_usuario_boleta FROM boletas",
    dueno: "id_usuario_boleta = ?",
    orden: "id_boleta"
  }
};

async function listarTabla(nombre, idUsuario = null) {
  const t = TABLAS[nombre];
  const donde = idUsuario === null ? "" : ` WHERE ${t.dueno}`;
  const [filas] = await pool.query(`${t.select}${donde} ORDER BY ${t.orden}`, idUsuario === null ? [] : [idUsuario]);
  return filas;
}

/* ---------------- Servicios y cupos ---------------- */
async function itemsPorIds(cx, ids) {
  if (!ids.length) return [];
  const [filas] = await cx.query(
    `SELECT i.id_item, i.tipo_item, i.estado_item, i.nombre_item, i.precio_base_item, i.id_destino_item, i.unidad_venta_item
     FROM catalogo_items i WHERE i.id_item IN (?)`,
    [ids]
  );
  return filas;
}

// Bloquea SOLO las filas de cupos de los planes (en orden de id, siempre el mismo orden)
// mientras dura la transacción: nadie más puede tomar esos cupos hasta que termine.
async function bloquearPlanes(cx, ids) {
  if (!ids.length) return [];
  const [filas] = await cx.query(
    "SELECT id_item, cupos_plan FROM items_plan WHERE id_item IN (?) ORDER BY id_item FOR UPDATE",
    [ids]
  );
  return filas;
}

async function ajustarCupos(cx, idItem, delta) {
  await cx.execute("UPDATE items_plan SET cupos_plan = cupos_plan - ? WHERE id_item = ?", [delta, idItem]);
}

/* ---------------- Cotizaciones, detalles y reservas ---------------- */
async function obtenerCotizacionBloqueada(cx, id) {
  const [filas] = await cx.execute(
    `SELECT *, ${fecha("fecha_viaje_cotizacion")} AS fecha_viaje FROM cotizaciones WHERE id_cotizacion = ? FOR UPDATE`,
    [id]
  );
  return filas[0] || null;
}

async function insertarCotizacion(cx, c) {
  const [r] = await cx.execute(
    `INSERT INTO cotizaciones (id_usuario_cotizacion, id_destino_principal_cotizacion, estado_cotizacion,
       porcentaje_impuesto_cotizacion, codigo_descuento_cotizacion, fecha_viaje_cotizacion,
       subtotal_cotizacion, descuento_cotizacion, impuesto_cotizacion, total_cotizacion)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [c.idUsuario, c.idDestino ?? null, c.estado, c.porcentajeIva, c.codigo || null, c.fechaViaje ?? null,
     c.subtotal, c.descuento, c.impuesto, c.total]
  );
  return r.insertId;
}

async function actualizarCotizacion(cx, id, campos) {
  const nombres = Object.keys(campos);
  await cx.execute(
    `UPDATE cotizaciones SET ${nombres.map((n) => `\`${n}\` = ?`).join(", ")} WHERE id_cotizacion = ?`,
    [...nombres.map((n) => campos[n]), id]
  );
}

async function insertarDetalle(cx, idCotizacion, l) {
  const [r] = await cx.execute(
    `INSERT INTO detalles_ventas (id_cotizacion_detalle, id_item_detalle, cantidad_detalle,
       precio_unitario_detalle, descuento_detalle, observaciones_detalle)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [idCotizacion, l.idItem, l.cantidad, l.precio, l.descuento || 0, l.nota || null]
  );
  return r.insertId;
}

async function actualizarDetalle(cx, idDetalle, l) {
  await cx.execute(
    `UPDATE detalles_ventas SET cantidad_detalle = ?, precio_unitario_detalle = ?, descuento_detalle = ?,
       observaciones_detalle = ? WHERE id_detalle_venta = ?`,
    [l.cantidad, l.precio, l.descuento || 0, l.nota || null, idDetalle]
  );
}

async function borrarDetalle(cx, idDetalle) {
  // La reserva de esa línea se borra sola (ON DELETE CASCADE)
  await cx.execute("DELETE FROM detalles_ventas WHERE id_detalle_venta = ?", [idDetalle]);
}

async function insertarReserva(cx, idDetalle, fechaViaje) {
  await cx.execute(
    `INSERT INTO reservas (id_detalle_venta_reserva, fecha_inicio_reserva, fecha_fin_reserva, estado_reserva)
     VALUES (?, ?, ?, 'confirmada')`,
    [idDetalle, fechaViaje, fechaViaje]
  );
}

async function cancelarReservasDeCotizacion(cx, idCotizacion) {
  await cx.execute(
    `UPDATE reservas r JOIN detalles_ventas d ON d.id_detalle_venta = r.id_detalle_venta_reserva
     SET r.estado_reserva = 'cancelada' WHERE d.id_cotizacion_detalle = ?`,
    [idCotizacion]
  );
}

// Líneas de una cotización con los datos del servicio
async function lineasDeCotizacion(cx, idCotizacion) {
  const [filas] = await cx.execute(
    `SELECT d.id_detalle_venta, d.id_item_detalle AS idItem, d.cantidad_detalle AS cantidad,
            d.precio_unitario_detalle AS precio, d.descuento_detalle AS descuento,
            d.observaciones_detalle AS nota, i.nombre_item AS nombre, i.tipo_item AS tipo,
            i.id_destino_item AS destino, i.estado_item AS estadoItem
     FROM detalles_ventas d JOIN catalogo_items i ON i.id_item = d.id_item_detalle
     WHERE d.id_cotizacion_detalle = ? ORDER BY d.id_detalle_venta`,
    [idCotizacion]
  );
  return filas;
}

/* ---------------- Ventas y abonos ---------------- */
async function obtenerVentaBloqueada(cx, idVenta) {
  const [filas] = await cx.execute(
    `SELECT v.id_venta, v.id_cotizacion_venta, v.id_usuario_venta, v.id_estado_venta, v.preferencia_pago_venta,
            ${fechaHora("v.fecha_venta")} AS fecha_venta,
            c.porcentaje_impuesto_cotizacion, c.total_cotizacion, c.subtotal_cotizacion, c.descuento_cotizacion,
            c.impuesto_cotizacion, ${fecha("c.fecha_viaje_cotizacion")} AS fecha_viaje
     FROM ventas v JOIN cotizaciones c ON c.id_cotizacion = v.id_cotizacion_venta
     WHERE v.id_venta = ? FOR UPDATE`,
    [idVenta]
  );
  return filas[0] || null;
}

async function insertarVenta(cx, v) {
  const [r] = await cx.execute(
    `INSERT INTO ventas (id_cotizacion_venta, id_usuario_venta, id_metodo_pago_venta, id_estado_venta,
       id_colegio_venta, preferencia_pago_venta)
     VALUES (?, ?, ?, 1, ?, ?)`,
    [v.idCotizacion, v.idUsuario, v.idMetodo ?? null, v.idColegio ?? null, v.preferencia]
  );
  return r.insertId;
}

async function actualizarEstadoVenta(cx, idVenta, idEstado) {
  await cx.execute("UPDATE ventas SET id_estado_venta = ? WHERE id_venta = ?", [idEstado, idVenta]);
}

async function sumaAbonos(cx, idVenta) {
  const [filas] = await cx.execute("SELECT COALESCE(SUM(valor_abono), 0) AS pagado FROM abonos WHERE id_venta_abono = ?", [idVenta]);
  return Number(filas[0].pagado);
}

async function insertarAbono(cx, a) {
  const [r] = await cx.execute(
    `INSERT INTO abonos (id_venta_abono, valor_abono, fecha_abono, id_usuario_abono)
     VALUES (?, ?, COALESCE(?, CURRENT_TIMESTAMP), ?)`,
    [a.idVenta, a.valor, a.fecha ?? null, a.idUsuario]
  );
  return r.insertId;
}

async function abonosDeVenta(cx, idVenta) {
  const [filas] = await cx.execute(
    `SELECT id_abono AS id, valor_abono AS amount, ${fechaHora("fecha_abono")} AS created_at
     FROM abonos WHERE id_venta_abono = ? ORDER BY id_abono`,
    [idVenta]
  );
  return filas;
}

async function metodoPorNombre(cx, nombre) {
  const [filas] = await cx.execute("SELECT id_metodo_pago FROM metodos_pagos WHERE nombre_metodo = ?", [nombre]);
  return filas[0] || null;
}

async function colegioDeUsuario(cx, idUsuario) {
  const [filas] = await cx.execute("SELECT id_colegio_usuario FROM usuarios WHERE id_usuario = ?", [idUsuario]);
  return filas[0]?.id_colegio_usuario ?? null;
}

/* ---------------- Boletas ---------------- */
async function insertarBoleta(idUsuario, codigo) {
  const [r] = await pool.execute("INSERT INTO boletas (num_boleta, id_usuario_boleta) VALUES (?, ?)", [codigo, idUsuario]);
  return r.insertId;
}

module.exports = {
  listarTabla, itemsPorIds, bloquearPlanes, ajustarCupos,
  obtenerCotizacionBloqueada, insertarCotizacion, actualizarCotizacion,
  insertarDetalle, actualizarDetalle, borrarDetalle, insertarReserva, cancelarReservasDeCotizacion, lineasDeCotizacion,
  obtenerVentaBloqueada, insertarVenta, actualizarEstadoVenta, sumaAbonos, insertarAbono, abonosDeVenta,
  metodoPorNombre, colegioDeUsuario, insertarBoleta
};
