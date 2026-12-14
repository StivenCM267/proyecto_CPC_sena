// Cálculos del portal de cliente y de estudiante a partir del modelo `db`.
// Solo funciones puras: la presentación vive en components/portal.
const isMine = (userId) => (row, key) => row[key] === userId;

// Rango de fechas (primera salida, último regreso) de un conjunto de reservas.
function dateRange(reservas) {
  if (!reservas.length) return { inicio: null, fin: null };
  return {
    inicio: reservas.reduce(
      (min, r) => (r.fecha_inicio_reserva < min ? r.fecha_inicio_reserva : min),
      reservas[0].fecha_inicio_reserva,
    ),
    fin: reservas.reduce(
      (max, r) => (r.fecha_fin_reserva > max ? r.fecha_fin_reserva : max),
      reservas[0].fecha_fin_reserva,
    ),
  };
}

// ── Cliente ─────────────────────────────────────────────
export function accountModel(db, user) {
  const cotizaciones = db.cotizaciones
    .filter((c) => c.id_usuario_cotizacion === user.id_usuario)
    .sort(
      (a, b) =>
        new Date(b.fecha_creacion_cotizacion) -
        new Date(a.fecha_creacion_cotizacion),
    );
  const ventas = db.ventas.filter(
    (v) => v.id_usuario_venta === user.id_usuario,
  );
  return { cotizaciones, ventas };
}

// Etiqueta que se muestra en una tarjeta del historial. Una cotización confirmada deja de ser lo que
// importa cuando ya hay venta: la etiqueta sigue el estado de la venta (Pendiente, Parcial, Pagado o
// Cancelado). Sin venta, se muestra el estado de la cotización (abierto, abandonado...).
export function estadoReserva(db, cot) {
  const venta = db.ventas.find((v) => v.id_cotizacion_venta === cot.id_cotizacion);
  const estado = venta
    ? db.estados_ventas.find((e) => e.id_estado_venta === venta.id_estado_venta)
    : null;
  const texto = estado ? estado.descripcion_estado : cot.estado_cotizacion;
  return { texto, clase: String(texto).toLowerCase() };
}

// Datos de una tarjeta del historial (una cotización y su venta, si existe).
export function quotationCard(db, cot) {
  const detalles = db.detalles_ventas.filter(
    (d) => d.id_cotizacion_detalle === cot.id_cotizacion,
  );
  const venta = db.ventas.find(
    (v) => v.id_cotizacion_venta === cot.id_cotizacion,
  );
  let pago = null;
  if (venta) {
    const reservas = db.reservas.filter((r) =>
      detalles.some((d) => d.id_detalle_venta === r.id_detalle_venta_reserva),
    );
    pago = {
      metodo: db.metodos_pagos.find(
        (m) => m.id_metodo_pago === venta.id_metodo_pago_venta,
      ),
      estado: db.estados_ventas.find(
        (e) => e.id_estado_venta === venta.id_estado_venta,
      ),
      fechas: reservas.length ? dateRange(reservas) : null,
    };
  }
  return {
    destino: db.destinos.find(
      (d) => d.id_destino === cot.id_destino_principal_cotizacion,
    ),
    pago,
    servicios: detalles.map((d) => ({
      detalle: d,
      item: db.catalogo_items.find((i) => i.id_item === d.id_item_detalle),
      precio:
        d.cantidad_detalle * d.precio_unitario_detalle -
        (d.descuento_detalle || 0),
    })),
  };
}

// ── Estudiante ──────────────────────────────────────────
const IMAGENES_DESTINO = [
  [/cartagena/i, "imagenes/cartagena.jfif"],
  [/guajira/i, "imagenes/guajira.jpg"],
  [/amazonas/i, "imagenes/amazonas.webp"],
  [/eje cafetero|cafeter/i, "imagenes/cafetero.webp"],
  [/pac[ií]fico/i, "imagenes/pacifico.jfif"],
  [/sierra nevada|nevada/i, "imagenes/nevada.webp"],
  [/san andr[eé]s/i, "imagenes/sandres.webp"],
];
export function imagenDestino(nombre) {
  const match = nombre && IMAGENES_DESTINO.find(([re]) => re.test(nombre));
  return match ? match[1] : "imagenes/fondo-borroso.webp";
}

export function tripModel(
  db,
  user,
  today = new Date().toISOString().slice(0, 10),
) {
  const mine = isMine(user.id_usuario);
  const colegio = db.colegios.find(
    (c) => c.id_colegio === user.id_colegio_usuario,
  );
  const curso = db.curso.find(
    (c) => c.id_curso === user.id_curso_pertenece_usuario,
  );
  const cotizacion =
    db.cotizaciones.find((c) => mine(c, "id_usuario_cotizacion")) || null;
  const boletas = db.boletas.filter((b) => mine(b, "id_usuario_boleta"));
  const destino = cotizacion
    ? db.destinos.find(
        (d) => d.id_destino === cotizacion.id_destino_principal_cotizacion,
      )
    : null;
  const venta = cotizacion
    ? db.ventas.find((v) => v.id_cotizacion_venta === cotizacion.id_cotizacion)
    : null;
  const estadoVenta = venta
    ? db.estados_ventas.find((e) => e.id_estado_venta === venta.id_estado_venta)
    : null;
  const detalles = cotizacion
    ? db.detalles_ventas.filter(
        (d) => d.id_cotizacion_detalle === cotizacion.id_cotizacion,
      )
    : [];
  const abonos = venta
    ? db.abonos.filter((a) => a.id_venta_abono === venta.id_venta)
    : [];
  const totalAbonado = abonos.reduce(
    (sum, a) => sum + Number(a.valor_abono || 0),
    0,
  );
  const total = cotizacion ? Number(cotizacion.total_cotizacion || 0) : 0;
  const saldo = Math.max(total - totalAbonado, 0);
  const pct =
    total > 0 ? Math.min(Math.round((totalAbonado / total) * 100), 100) : 0;
  const ids = detalles.map((d) => d.id_detalle_venta);
  const { inicio, fin } = dateRange(
    db.reservas.filter((r) => ids.includes(r.id_detalle_venta_reserva)),
  );
  const hecho = [
    !!cotizacion,
    total > 0 && pct >= 100,
    boletas.length > 0,
    !!fin && String(fin).slice(0, 10) < today,
  ];
  return {
    colegio,
    curso,
    cotizacion,
    boletas,
    destino,
    estadoVenta,
    detalles,
    totalAbonado,
    total,
    saldo,
    pct,
    fechaInicio: inicio,
    fechaFin: fin,
    hecho,
    actual: hecho.indexOf(false), // la primera etapa pendiente es la "actual"
    nombreDestino: destino ? destino.nombre_destino : "Destino por confirmar",
    colegioTxt: colegio
      ? `${colegio.nombre_colegio}${curso ? " · " + curso.nombre_curso : ""}`
      : "Colegio sin asignar",
  };
}
