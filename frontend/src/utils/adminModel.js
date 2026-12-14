import { ENTITIES } from "../data/adminSchema";
// Consultas sobre el modelo del panel (`DB`): etiquetas de llaves foráneas,
// búsqueda y totales de una venta. Solo lógica, sin HTML.
export const subtotalOf = (d) =>
  (Number(d.cantidad_detalle) || 0) * (Number(d.precio_unitario_detalle) || 0) -
  (Number(d.descuento_detalle) || 0);

export function adminModel(DB) {
  const getRecord = (key, id) =>
    DB[key].find((r) => String(r[ENTITIES[key].pk]) === String(id));
  function fkLabel(key, id) {
    if (id === null || id === undefined || id === "") return null;
    const rec = getRecord(key, id);
    return rec ? rec[ENTITIES[key].displayField] : `#${id} (no encontrado)`;
  }
  // Opciones de un <select> que apunta a otra tabla. Siempre incluye el valor
  // ya guardado, aunque ya no cumpla el filtro, para no ocultarlo en silencio.
  function fkOptions(key, selected, filter) {
    const cfg = ENTITIES[key];
    const records = filter
      ? DB[key].filter(
          (r) =>
            String(r[filter.field]) === String(filter.equals) ||
            String(r[cfg.pk]) === String(selected),
        )
      : DB[key];
    return records.map((r) => ({
      value: r[cfg.pk],
      label: `#${r[cfg.pk]} — ${r[cfg.displayField]}`,
    }));
  }
  function searchText(key, row) {
    const cfg = ENTITIES[key];
    return cfg.columns
      .map((c) => {
        const f = cfg.fields.find((f) => f.key === c);
        return f?.type === "fk" ? fkLabel(f.fk, row[c]) || "" : row[c];
      })
      .join(" ")
      .toLowerCase();
  }
  function columnLabel(key, col) {
    if (col === "subtotal_calc") return "Subtotal";
    const f = ENTITIES[key].fields.find((f) => f.key === col);
    return f ? f.label : col.replace(/^id_/, "").replace(/_/g, " ");
  }
  function dashboard() {
    const byDate = (a, b) => new Date(b.fecha_venta) - new Date(a.fecha_venta);
    return {
      confirmedTotal: DB.cotizaciones
        .filter((c) => c.estado_cotizacion === "confirmado")
        .reduce((sum, c) => sum + Number(c.total_cotizacion || 0), 0),
      openQuotes: DB.cotizaciones.filter(
        (c) => c.estado_cotizacion === "abierto",
      ).length,
      activeUsers: DB.usuarios.filter((u) => Number(u.id_estado_usuario) === 1)
        .length,
      lastSales: [...DB.ventas].sort(byDate).slice(0, 5),
      lastUsers: [...DB.usuarios]
        .sort((a, b) => b.id_usuario - a.id_usuario)
        .slice(0, 5),
    };
  }
  // Todo lo que muestra el detalle de una venta: cotización, servicios y abonos.
  function saleDetail(id) {
    const venta = getRecord("ventas", id);
    if (!venta) return null;
    const cot = venta.id_cotizacion_venta
      ? getRecord("cotizaciones", venta.id_cotizacion_venta)
      : null;
    const detalles = (
      cot
        ? DB.detalles_ventas.filter(
            (d) => d.id_cotizacion_detalle === cot.id_cotizacion,
          )
        : []
    ).map((d) => ({
      ...d,
      item: getRecord("catalogo_items", d.id_item_detalle),
      reserva: DB.reservas.find(
        (r) => r.id_detalle_venta_reserva === d.id_detalle_venta,
      ),
      subtotal: subtotalOf(d),
    }));
    const abonos = DB.abonos.filter((a) => a.id_venta_abono === venta.id_venta);
    const totalAbonado = abonos.reduce(
      (s, a) => s + (Number(a.valor_abono) || 0),
      0,
    );
    const total = cot ? Number(cot.total_cotizacion) || 0 : 0;
    return {
      venta,
      cot,
      destino: cot
        ? getRecord("destinos", cot.id_destino_principal_cotizacion)
        : null,
      estadoVenta: getRecord("estados_ventas", venta.id_estado_venta),
      metodoPago: getRecord("metodos_pagos", venta.id_metodo_pago_venta),
      colegio: venta.id_colegio_venta
        ? getRecord("colegios", venta.id_colegio_venta)
        : null,
      comprador: getRecord("usuarios", venta.id_usuario_venta),
      detalles,
      abonos,
      totalAbonado,
      total,
      saldo: Math.max(total - totalAbonado, 0),
      pct:
        total > 0 ? Math.min(Math.round((totalAbonado / total) * 100), 100) : 0,
    };
  }
  // Servicios que ya existen de un tipo (HOTEL, ACTIVIDAD, TRANSPORTE...) para elegirlos por su nombre.
  // Los inactivos no se ofrecen, salvo los ya elegidos (para no ocultarlos en silencio al editar).
  function itemOptions(tipo, selected) {
    const elegidos = new Set(
      String(selected ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    );
    return DB.catalogo_items
      .filter(
        (i) =>
          i.tipo_item === tipo &&
          (i.estado_item === "activo" || elegidos.has(String(i.id_item))),
      )
      .map((i) => {
        const destino = i.id_destino_item
          ? getRecord("destinos", i.id_destino_item)?.nombre_destino
          : null;
        return {
          value: i.id_item,
          label:
            i.nombre_item +
            (destino ? ` · ${destino}` : "") +
            (i.estado_item === "activo" ? "" : " (inactivo)"),
        };
      });
  }
  return {
    getRecord,
    itemOptions,
    fkLabel,
    fkOptions,
    searchText,
    columnLabel,
    dashboard,
    saleDetail,
  };
}
