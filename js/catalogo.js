/**
 * CPC TURISMO — catalogo.js
 * Catálogo de servicios + motor de cotización (carrito)
 *
 * Los datos y la lógica de este archivo replican en el front-end
 * la estructura real de la base de datos `cpc_turismo`:
 *   catalogo_items (tabla maestra, herencia)
 *     └─ planes / hoteles / actividades / transportes / extras (extensión 1:1)
 *   destinos
 *   servicios_adicionales + hoteles_servicios (N:M, amenidades de hotel)
 *   cotizaciones + detalles_ventas (carrito / cotización actual)
 *
 * El cálculo de totales reproduce el trigger `trg_cotizacion_calcular_totales`
 * y el manejo de cupos reproduce los triggers de `detalles_ventas`
 * (trg_detalle_insert_validar_cupo / trg_detalle_delete_devolver_cupo / trg_detalle_update_ajustar_cupo).
 *
 * Cuando el back-end (Node + Express + MySQL) esté conectado, las
 * funciones marcadas con "// TODO backend" son las que deben
 * reemplazarse por llamadas reales a la API (fetch a /api/catalogo,
 * /api/cotizaciones, etc.) — el resto de la UI no debería cambiar.
 */

'use strict';

/* ════════════════════════════════════════════════════
   1. DATOS — reflejan la estructura de la "BD" simulada en /data
════════════════════════════════════════════════════ */

// TODO backend: reemplazar por fetch('/api/destinos')
// Estos arreglos arrancan vacíos: se llenan siempre desde la misma "BD"
// compartida (JSON de /data + localStorage) que usa el panel de
// administración, mediante sincronizarConAdmin(). Ver INICIALIZACIÓN
// más abajo, que espera "CPC.ready" antes de sincronizar y pintar.
let DESTINOS = [];

// TODO backend: reemplazar por fetch('/api/servicios-adicionales')
const SERVICIOS_ADICIONALES = [];
const HOTELES_SERVICIOS = []; // pares { id_item, id_servicio }

/**
 * catalogo_items + tabla de extensión ya combinadas (equivalente a
 * lo que harían las vistas vista_catalogo / vista_planes_disponibles
 * con un JOIN a planes/hoteles/actividades/transportes/extras).
 */
// TODO backend: reemplazar por fetch('/api/catalogo')
let CATALOGO_ITEMS = [];

// Copia mutable de cupos disponibles (se descuenta/devuelve igual que
// los triggers trg_detalle_insert_validar_cupo / trg_detalle_delete_devolver_cupo)
const CUPOS_DISPONIBLES = {};
function recalcularCupos() {
  Object.keys(CUPOS_DISPONIBLES).forEach(k => delete CUPOS_DISPONIBLES[k]);
  CATALOGO_ITEMS.forEach(it => {
    if (it.tipo_item === 'PLAN') CUPOS_DISPONIBLES[it.id_item] = it.ext.cupos_plan;
  });
}
recalcularCupos();

/**
 * Convierte un registro de `DB.catalogo_items` (formato plano, con
 * columnas "ext_xxx_hotel" / "ext_xxx_plan" / etc., tal como lo guarda
 * y edita js/admin.js) al formato anidado { ...item, ext: {...} } que
 * usa el resto de este archivo.
 */
function mapItemDeAdmin(item) {
  const base = {};
  const ext = {};
  Object.keys(item).forEach(key => {
    if (key.startsWith('ext_')) {
      ext[key.slice(4)] = item[key];
    } else {
      base[key] = item[key];
    }
  });
  base.ext = ext;
  return base;
}

/**
 * Sincroniza DESTINOS y CATALOGO_ITEMS con la misma "base de datos"
 * (localStorage) que usa el panel de administración (admin.html),
 * cargada/gestionada por js/cpc-seed.js. Así, cualquier destino o
 * servicio que se cree/edite/elimine desde el admin aparece aquí.
 */
// Códigos de descuento (equivalen a descuento_cotizacion), leídos de
// data/codigos_descuento.json a través de sincronizarConAdmin().
let CODIGOS_DESCUENTO = {};

function sincronizarConAdmin() {
  if (!window.CPC || typeof CPC.loadDB !== 'function') return;
  try {
    const db = CPC.loadDB();
    if (Array.isArray(db.destinos)) {
      DESTINOS = db.destinos;
    }
    if (Array.isArray(db.catalogo_items)) {
      CATALOGO_ITEMS = db.catalogo_items.map(mapItemDeAdmin);
    }
    if (Array.isArray(db.codigos_descuento)) {
      CODIGOS_DESCUENTO = {};
      db.codigos_descuento.forEach(c => { CODIGOS_DESCUENTO[c.codigo] = c.porcentaje_descuento; });
    }
    recalcularCupos();
  } catch (e) {
    console.warn('CPC: no se pudo sincronizar el catálogo con el panel de admin.', e);
  }
}

const PORCENTAJE_IMPUESTO = 19.00; // cotizaciones.porcentaje_impuesto_cotizacion (default)
const WHATSAPP_URL = 'https://w.app/k0myt7';

const TIPO_LABEL = {
  PLAN: 'Plan', HOTEL: 'Hotel', ACTIVIDAD: 'Actividad',
  TRANSPORTE: 'Transporte', EXTRA: 'Extra'
};
const TIPO_ICON = {
  PLAN: 'ti-map-2', HOTEL: 'ti-building', ACTIVIDAD: 'ti-trekking',
  TRANSPORTE: 'ti-car', EXTRA: 'ti-shield-check'
};
const UNIDAD_LABEL = {
  unico: 'cantidad', por_persona: 'personas', por_noche: 'noches', por_dia: 'días'
};
const UNIDAD_SUFIJO = {
  unico: '', por_persona: '/persona', por_noche: '/noche', por_dia: '/día'
};

/* ════════════════════════════════════════════════════
   2. UTILIDADES
════════════════════════════════════════════════════ */

// formatCOP ahora vive en js/main.js (cárgalo antes de este archivo)

function getItem(id) {
  return CATALOGO_ITEMS.find(i => i.id_item === Number(id));
}

function getDestinoNombre(id) {
  if (id == null) return 'Todos los destinos';
  const d = DESTINOS.find(x => x.id_destino === Number(id));
  return d ? d.nombre_destino : '—';
}

function getServiciosDeHotel(id_item) {
  return HOTELES_SERVICIOS
    .filter(hs => hs.id_item === id_item)
    .map(hs => SERVICIOS_ADICIONALES.find(s => s.id_servicio === hs.id_servicio))
    .filter(Boolean);
}

function showToast(msg, tipo = 'ok') {
  const existing = document.getElementById('cpc-toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.id = 'cpc-toast';
  toast.className = 'cpc-toast' + (tipo === 'error' ? ' cpc-toast--error' : '');
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.textContent = msg;
  document.body.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('is-visible'));
  setTimeout(() => {
    toast.classList.remove('is-visible');
    setTimeout(() => toast.remove(), 300);
  }, 3200);
}

/* ════════════════════════════════════════════════════
   3. ESTADO DE LA COTIZACIÓN (equivalente a `cotizaciones` + `detalles_ventas`)
════════════════════════════════════════════════════ */

const STORAGE_KEY = 'cpc_cotizacion_v1';

/**
 * cotizacion = {
 *   estado_cotizacion: 'abierto' | 'confirmado' | 'abandonado',
 *   id_destino_principal_cotizacion: number|null,
 *   codigo_descuento: string|null,
 *   detalles: [{ id_item_detalle, cantidad_detalle, precio_unitario_detalle, observaciones_detalle }]
 * }
 */
// Se carga sin tocar cupos todavía (CATALOGO_ITEMS aún está vacío en este
// punto — los datos reales llegan de forma asíncrona vía CPC.ready). La
// restauración de cupos ocurre en restaurarCuposDeCotizacion(), llamada en
// INICIALIZACIÓN justo después de sincronizarConAdmin().
let cotizacion = cargarCotizacionSinCupos();

function cotizacionPorDefecto() {
  return {
    estado_cotizacion: 'abierto',
    id_destino_principal_cotizacion: null,
    codigo_descuento: null,
    detalles: []
  };
}

function cargarCotizacionSinCupos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cotizacionPorDefecto();
    return JSON.parse(raw);
  } catch (e) {
    return cotizacionPorDefecto();
  }
}

/** Descuenta de CUPOS_DISPONIBLES lo ya reservado por el carrito guardado
 *  en localStorage. Debe llamarse después de sincronizarConAdmin() (una vez
 *  CATALOGO_ITEMS ya tiene los datos reales y los cupos están recién
 *  recalculados a su valor máximo). */
function restaurarCuposDeCotizacion() {
  cotizacion.detalles.forEach(d => {
    const item = getItem(d.id_item_detalle);
    if (item && item.tipo_item === 'PLAN') {
      CUPOS_DISPONIBLES[item.id_item] -= d.cantidad_detalle;
    }
  });
}

function guardarCotizacion() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cotizacion));
}

/**
 * sp_agregar_item_cotizacion — valida existencia/estado del ítem y,
 * si es un PLAN, valida y descuenta cupos (trg_detalle_insert_validar_cupo).
 */
function agregarItemCotizacion(id_item, cantidad, observacion) {
  const item = getItem(id_item);

  if (!item) {
    return { ok: false, msg: 'El ítem indicado no existe en el catálogo.' };
  }
  if (item.estado_item === 'inactivo') {
    return { ok: false, msg: 'El ítem indicado no está disponible actualmente.' };
  }
  if (cotizacion.estado_cotizacion !== 'abierto') {
    return { ok: false, msg: 'Tu cotización no está abierta. Inicia una nueva.' };
  }

  if (item.tipo_item === 'PLAN') {
    const cupos = CUPOS_DISPONIBLES[item.id_item];
    if (cupos < cantidad) {
      return { ok: false, msg: `No hay cupos suficientes disponibles para este plan (quedan ${cupos}).` };
    }
    CUPOS_DISPONIBLES[item.id_item] -= cantidad;
  }

  const existente = cotizacion.detalles.find(d => d.id_item_detalle === item.id_item);
  if (existente) {
    existente.cantidad_detalle += cantidad;
    if (observacion) existente.observaciones_detalle = observacion;
  } else {
    cotizacion.detalles.push({
      id_item_detalle: item.id_item,
      cantidad_detalle: cantidad,
      precio_unitario_detalle: item.precio_base_item, // precio "congelado"
      observaciones_detalle: observacion || ''
    });
  }

  // Fija el destino principal de la cotización con el primer ítem con destino
  if (cotizacion.id_destino_principal_cotizacion == null && item.id_destino_item != null) {
    cotizacion.id_destino_principal_cotizacion = item.id_destino_item;
  }

  guardarCotizacion();
  return { ok: true };
}

/**
 * trg_detalle_delete_devolver_cupo + DELETE — quita una línea y devuelve cupos.
 */
function quitarItemCotizacion(id_item) {
  const idx = cotizacion.detalles.findIndex(d => d.id_item_detalle === id_item);
  if (idx === -1) return;
  const detalle = cotizacion.detalles[idx];
  const item = getItem(id_item);
  if (item && item.tipo_item === 'PLAN') {
    CUPOS_DISPONIBLES[item.id_item] += detalle.cantidad_detalle;
  }
  cotizacion.detalles.splice(idx, 1);
  guardarCotizacion();
}

/**
 * trg_detalle_update_ajustar_cupo — cambia la cantidad de una línea,
 * validando/ajustando cupos si es un plan.
 */
function actualizarCantidad(id_item, nuevaCantidad) {
  const detalle = cotizacion.detalles.find(d => d.id_item_detalle === id_item);
  if (!detalle) return { ok: false };
  if (nuevaCantidad < 1) return quitarItemCotizacion(id_item), { ok: true };

  const item = getItem(id_item);
  if (item && item.tipo_item === 'PLAN') {
    const delta = nuevaCantidad - detalle.cantidad_detalle;
    if (delta > 0 && CUPOS_DISPONIBLES[item.id_item] < delta) {
      return { ok: false, msg: 'No hay cupos suficientes para aumentar la cantidad.' };
    }
    CUPOS_DISPONIBLES[item.id_item] -= delta;
  }
  detalle.cantidad_detalle = nuevaCantidad;
  guardarCotizacion();
  return { ok: true };
}

/**
 * sp_recalcular_totales_cotizacion + trg_cotizacion_calcular_totales
 */
function calcularTotales() {
  const subtotal = cotizacion.detalles.reduce(
    (acc, d) => acc + d.cantidad_detalle * d.precio_unitario_detalle, 0
  );
  const porcentajeDescuento = cotizacion.codigo_descuento
    ? (CODIGOS_DESCUENTO[cotizacion.codigo_descuento] || 0)
    : 0;
  const descuento = Math.round(subtotal * porcentajeDescuento * 100) / 100;
  const impuesto = Math.round((subtotal - descuento) * PORCENTAJE_IMPUESTO) / 100;
  const total = subtotal - descuento + impuesto;
  return { subtotal, descuento, impuesto, total };
}

/**
 * sp_abandonar_cotizacion
 */
function vaciarCotizacion() {
  cotizacion.detalles.forEach(d => {
    const item = getItem(d.id_item_detalle);
    if (item && item.tipo_item === 'PLAN') {
      CUPOS_DISPONIBLES[item.id_item] += d.cantidad_detalle;
    }
  });
  cotizacion = cotizacionPorDefecto();
  guardarCotizacion();
}

/**
 * sp_confirmar_venta — VERSIÓN CONECTADA A LA BD COMPARTIDA
 * (antes esta función solo marcaba el carrito local como
 * "confirmado" y devolvía un id_venta aleatorio: no quedaba
 * ningún registro real, ni en el panel de admin ni en "Mi viaje").
 *
 * Ahora hay dos caminos reales, ambos escritos en la misma
 * localStorage que usa admin.html vía js/cpc-seed.js:
 *   - finalizarComoCotizacion: solo cotización + detalles (estado
 *     "abierto"), para que un asesor la revise. Sin pago ni fechas.
 *   - finalizarComoReserva: cotización "confirmado" + venta +
 *     una reserva por cada servicio, con la fecha elegida. Esto es
 *     lo que hace que el viaje aparezca en mi-viaje.html.
 */
function nextId(lista, pk) {
  return lista.reduce((max, r) => Math.max(max, Number(r[pk]) || 0), 0) + 1;
}

function nowSQL() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/** Crea la cotización + sus detalles (compartido por ambos caminos). */
function persistirCotizacion(id_usuario, estado) {
  if (!window.CPC || typeof CPC.loadDB !== 'function') {
    return { ok: false, msg: 'No se pudo conectar con la base de datos del sitio.' };
  }
  const db = CPC.loadDB();
  const totales = calcularTotales();

  const id_cotizacion = nextId(db.cotizaciones, 'id_cotizacion');
  db.cotizaciones.push({
    id_cotizacion,
    id_usuario_cotizacion: id_usuario,
    id_destino_principal_cotizacion: cotizacion.id_destino_principal_cotizacion,
    estado_cotizacion: estado,
    porcentaje_impuesto_cotizacion: PORCENTAJE_IMPUESTO,
    subtotal_cotizacion: totales.subtotal,
    descuento_cotizacion: totales.descuento,
    impuesto_cotizacion: totales.impuesto,
    total_cotizacion: totales.total,
    fecha_creacion_cotizacion: nowSQL()
  });

  let nextDetId = nextId(db.detalles_ventas, 'id_detalle_venta');
  const detallesCreados = [];
  cotizacion.detalles.forEach(d => {
    const det = {
      id_detalle_venta: nextDetId++,
      id_cotizacion_detalle: id_cotizacion,
      id_item_detalle: d.id_item_detalle,
      cantidad_detalle: d.cantidad_detalle,
      precio_unitario_detalle: d.precio_unitario_detalle,
      descuento_detalle: 0,
      observaciones_detalle: d.observaciones_detalle || '',
      fecha_agregado_detalle: nowSQL()
    };
    db.detalles_ventas.push(det);
    detallesCreados.push(det);
  });

  return { ok: true, db, id_cotizacion, detallesCreados, totales };
}

/** Camino 1: "Guardar cotización" — sin pago, sin fechas. */
function finalizarComoCotizacion(id_usuario) {
  if (cotizacion.detalles.length === 0) {
    return { ok: false, msg: 'La cotización no tiene servicios agregados.' };
  }
  const res = persistirCotizacion(id_usuario, 'abierto');
  if (!res.ok) return res;
  CPC.saveDB(res.db);
  return res;
}

/** Camino 2: "Reservar mi cupo" — cotización confirmada + venta + reservas. */
function finalizarComoReserva(id_usuario, metodoPagoNombre, fechaInicioStr) {
  if (cotizacion.detalles.length === 0) {
    return { ok: false, msg: 'La cotización no tiene servicios agregados.' };
  }
  const base = persistirCotizacion(id_usuario, 'confirmado');
  if (!base.ok) return base;
  const { db, id_cotizacion, detallesCreados, totales } = base;

  const metodoPago = db.metodos_pagos.find(m => m.nombre_metodo === metodoPagoNombre);
  const usuario = db.usuarios.find(u => u.id_usuario === id_usuario);

  const id_venta = nextId(db.ventas, 'id_venta');
  db.ventas.push({
    id_venta,
    id_cotizacion_venta: id_cotizacion,
    fecha_venta: nowSQL(),
    id_usuario_venta: id_usuario,
    id_metodo_pago_venta: metodoPago ? metodoPago.id_metodo_pago : db.metodos_pagos[0].id_metodo_pago,
    id_estado_venta: 1, // Pendiente — se acaba de reservar, falta abonar/pagar
    id_colegio_venta: (usuario && usuario.id_colegio_usuario) || null
  });

  // Duración del viaje = la del plan de mayor duración en el carrito (mínimo 1 día)
  let duracionDias = 1;
  cotizacion.detalles.forEach(d => {
    const item = getItem(d.id_item_detalle);
    if (item && item.tipo_item === 'PLAN' && item.ext.duracion_dias_plan > duracionDias) {
      duracionDias = item.ext.duracion_dias_plan;
    }
  });
  const fechaInicio = new Date(fechaInicioStr + 'T00:00:00');
  const fechaFin = new Date(fechaInicio);
  fechaFin.setDate(fechaFin.getDate() + Math.max(0, duracionDias - 1));
  const toISO = d => d.toISOString().slice(0, 10);

  let nextReservaId = nextId(db.reservas, 'id_reserva');
  detallesCreados.forEach(det => {
    db.reservas.push({
      id_reserva: nextReservaId++,
      id_detalle_venta_reserva: det.id_detalle_venta,
      fecha_inicio_reserva: toISO(fechaInicio),
      fecha_fin_reserva: toISO(fechaFin),
      estado_reserva: 'confirmada'
    });
  });

  CPC.saveDB(db);
  return { ok: true, id_cotizacion, id_venta, totales };
}

/* ════════════════════════════════════════════════════
   4. RENDER — CATÁLOGO
════════════════════════════════════════════════════ */

const state = {
  tipo: 'todos',
  destino: 'todos',
  q: '',
  focusId: null // set cuando se llega desde "?item=ID" (p.ej. desde los planes destacados del home)
};

function metaPorTipo(item) {
  const e = item.ext;
  switch (item.tipo_item) {
    case 'PLAN':
      return [
        `<span><i class="ti ti-calendar-time" aria-hidden="true"></i> ${e.duracion_dias_plan} días</span>`,
        `<span><i class="ti ti-plane" aria-hidden="true"></i> ${e.medio_transporte_plan}</span>`,
        `<span><i class="ti ti-tools-kitchen-2" aria-hidden="true"></i> ${e.alimentacion_plan}</span>`
      ].join('');
    case 'HOTEL':
      return [
        `<span class="cat-stars-line">${'<i class="ti ti-star" aria-hidden="true"></i>'.repeat(e.categoria_estrellas_hotel)} ${e.categoria_estrellas_hotel} estrellas</span>`,
        `<span><i class="ti ti-bed" aria-hidden="true"></i> Hab. ${e.tipo_habitacion_hotel}</span>`,
        `<span><i class="ti ti-map-pin" aria-hidden="true"></i> ${e.ubicacion_hotel}</span>`
      ].join('');
    case 'ACTIVIDAD':
      return `<span><i class="ti ti-clock" aria-hidden="true"></i> ${e.duracion_actividad}</span>`;
    case 'TRANSPORTE':
      return [
        `<span><i class="ti ti-route" aria-hidden="true"></i> ${e.origen_transporte} → ${e.destino_transporte}</span>`,
        `<span><i class="ti ti-users" aria-hidden="true"></i> Hasta ${e.capacidad_pasajeros_transporte} pax</span>`
      ].join('');
    case 'EXTRA':
      return [
        `<span><i class="ti ti-tag" aria-hidden="true"></i> ${e.categoria_extra}</span>`,
        e.dias_vigencia_extra ? `<span><i class="ti ti-calendar-event" aria-hidden="true"></i> ${e.dias_vigencia_extra} días de vigencia</span>` : ''
      ].join('');
    default:
      return '';
  }
}

function amenidadesHotel(item) {
  if (item.tipo_item !== 'HOTEL') return '';
  const servicios = getServiciosDeHotel(item.id_item);
  if (!servicios.length) return '';
  return `<div class="cat-amenidades">${
    servicios.map(s => `<span class="cat-amenidad">${s.nombre_servicio}</span>`).join('')
  }</div>`;
}

function badgeDisponibilidad(item) {
  if (item.tipo_item !== 'PLAN') return '';
  const cupos = CUPOS_DISPONIBLES[item.id_item];
  if (cupos <= 0) return `<span class="cat-cupos cat-cupos--agotado">Sin cupos</span>`;
  if (cupos <= 5) return `<span class="cat-cupos cat-cupos--bajo"><i class="ti ti-alert-triangle" aria-hidden="true"></i> Quedan ${cupos} cupos</span>`;
  return `<span class="cat-cupos"><i class="ti ti-users" aria-hidden="true"></i> ${cupos} cupos disponibles</span>`;
}

function crearCard(item) {
  const article = document.createElement('article');
  article.className = 'cat-card';
  article.dataset.tipo = item.tipo_item;
  article.dataset.destino = item.id_destino_item == null ? 'sin_destino' : item.id_destino_item;

  const agotado = item.tipo_item === 'PLAN' && CUPOS_DISPONIBLES[item.id_item] <= 0;
  const unidad = item.unidad_venta_item;

  article.innerHTML = `
    ${cardImagenHTML(item)}

    <div class="cat-card-body">
      <div class="cat-card-top">
        <span class="cat-badge cat-badge--${item.tipo_item.toLowerCase()}">
          <i class="ti ${TIPO_ICON[item.tipo_item]}" aria-hidden="true"></i> ${TIPO_LABEL[item.tipo_item]}
        </span>
        <span class="cat-destino"><i class="ti ti-map-pin" aria-hidden="true"></i> ${getDestinoNombre(item.id_destino_item)}</span>
      </div>

      <h3 class="cat-card-title">${item.nombre_item}</h3>
      <p class="cat-card-desc">${item.descripcion_item}</p>

      <div class="cat-card-meta">${metaPorTipo(item)}</div>
      ${amenidadesHotel(item)}
      ${badgeDisponibilidad(item)}

      <button type="button" class="cat-more-btn" data-action="detalles">
        Ver más detalles <i class="ti ti-arrow-right" aria-hidden="true"></i>
      </button>

      <div class="cat-card-footer">
        <div class="cat-price-block">
          <span class="cat-price">${formatCOP(item.precio_base_item)}</span>
          <span class="cat-price-unit">${UNIDAD_SUFIJO[unidad] || ''}</span>
        </div>

        <div class="cat-add-row">
          <div class="cat-stepper" role="group" aria-label="Cantidad">
            <button type="button" class="cat-step-btn" data-action="menos" aria-label="Disminuir">−</button>
            <input type="number" class="cat-step-input" value="1" min="1" max="99" aria-label="${UNIDAD_LABEL[unidad]}">
            <button type="button" class="cat-step-btn" data-action="mas" aria-label="Aumentar">+</button>
          </div>
          <button type="button" class="cat-add-btn" ${agotado ? 'disabled' : ''}>
            <i class="ti ti-shopping-cart-plus" aria-hidden="true"></i> ${agotado ? 'Agotado' : 'Agregar'}
          </button>
        </div>

        <details class="cat-obs">
          <summary>Añadir una nota</summary>
          <label class="cat-obs-label">
            Observación (opcional)
            <input type="text" class="cat-obs-input" maxlength="255" placeholder="Ej: 2 noches, alergias, hora de llegada...">
          </label>
        </details>
      </div>
    </div>
  `;

  const stepInput = article.querySelector('.cat-step-input');
  article.querySelector('[data-action="menos"]').addEventListener('click', () => {
    stepInput.value = Math.max(1, Number(stepInput.value) - 1);
  });
  article.querySelector('[data-action="mas"]').addEventListener('click', () => {
    stepInput.value = Math.min(99, Number(stepInput.value) + 1);
  });

  article.querySelector('.cat-add-btn').addEventListener('click', () => {
    const cantidad = Math.max(1, Number(stepInput.value) || 1);
    const observacion = article.querySelector('.cat-obs-input').value.trim();
    const res = agregarItemCotizacion(item.id_item, cantidad, observacion);
    if (!res.ok) {
      showToast(res.msg, 'error');
      return;
    }
    showToast(`"${item.nombre_item}" añadido a tu cotización.`);
    renderCatalogo(); // refresca cupos visibles
    renderCotizacion();
    abrirPanelCotizacion();
  });

  article.querySelector('[data-action="detalles"]').addEventListener('click', () => {
    abrirDetalleItem(item);
  });

  return article;
}

/* ── Imagen de la card: foto real si existe, o un fallback con
   ícono/degradado según el tipo de servicio (nunca queda "rota").
   El ícono de respaldo siempre está en el DOM (oculto por CSS) para
   que, si la ruta de la imagen falla al cargar, catImgError() solo
   necesite añadir una clase — sin reconstruir HTML a mano. ──────── */
function cardImagenHTML(item) {
  const src = (item.imagen_item || '').trim();
  const tipoClass = item.tipo_item.toLowerCase();
  const sinFoto = !src ? ' cat-card-img--placeholder' : '';
  return `
    <div class="cat-card-img cat-card-img--${tipoClass}${sinFoto}">
      <i class="ti ${TIPO_ICON[item.tipo_item]} cat-card-img-fallback-icon" aria-hidden="true"></i>
      ${src ? `<img src="${src}" alt="${item.nombre_item}" loading="lazy" onerror="catImgError(this)">` : ''}
    </div>`;
}

// Si la ruta de imagen configurada (desde el admin) no carga, en vez
// de mostrar el ícono roto del navegador, se activa el fallback visual.
function catImgError(imgEl) {
  imgEl.closest('.cat-card-img, .info-modal-img')?.classList.add('cat-card-img--placeholder');
  imgEl.remove();
}

function itemPasaFiltro(item) {
  // Si venimos de un link "Ver este plan" (?item=ID) desde el home,
  // mostramos únicamente ese ítem sin importar los demás filtros.
  if (state.focusId != null) return item.id_item === state.focusId;

  const pasaTipo = state.tipo === 'todos' || item.tipo_item === state.tipo;
  const pasaDestino = state.destino === 'todos'
    || item.id_destino_item == null // los extras sin destino siempre se muestran
    || String(item.id_destino_item) === state.destino;
  // Búsqueda sin distinguir tildes ni mayúsculas ("baru" encuentra "Barú")
  const sinTildes = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const q = sinTildes(state.q.trim());
  const pasaBusqueda = !q
    || sinTildes(item.nombre_item).includes(q)
    || sinTildes(item.descripcion_item).includes(q);
  return pasaTipo && pasaDestino && pasaBusqueda;
}

function renderCatalogo() {
  const grid = document.getElementById('catGrid');
  const empty = document.getElementById('catEmpty');
  if (!grid) return;

  const activos = CATALOGO_ITEMS.filter(i => i.estado_item === 'activo');
  const visibles = activos.filter(itemPasaFiltro);

  grid.innerHTML = '';
  visibles.forEach(item => grid.appendChild(crearCard(item)));

  empty.hidden = visibles.length > 0;
  grid.hidden = visibles.length === 0;

  const counter = document.getElementById('catCounter');
  if (counter) {
    counter.textContent = `${visibles.length} servicio${visibles.length === 1 ? '' : 's'} disponible${visibles.length === 1 ? '' : 's'}`;
  }
}

/* ════════════════════════════════════════════════════
   5. RENDER — PANEL DE COTIZACIÓN
════════════════════════════════════════════════════ */

function renderCotizacion() {
  const lista = document.getElementById('quoteList');
  const emptyMsg = document.getElementById('quoteEmpty');
  const badge = document.getElementById('quoteBadge');
  const destinoEl = document.getElementById('quoteDestino');
  const confirmScreen = document.getElementById('quoteConfirmScreen');
  const formScreen = document.getElementById('quoteFormScreen');

  if (!lista) return;

  const totalItems = cotizacion.detalles.reduce((a, d) => a + d.cantidad_detalle, 0);
  badge.textContent = totalItems;
  badge.hidden = totalItems === 0;

  destinoEl.textContent = getDestinoNombre(cotizacion.id_destino_principal_cotizacion);

  if (cotizacion.estado_cotizacion === 'confirmado') {
    formScreen.hidden = true;
    confirmScreen.hidden = false;
    return;
  }
  confirmScreen.hidden = true;
  formScreen.hidden = false;

  lista.innerHTML = '';
  emptyMsg.hidden = cotizacion.detalles.length > 0;

  cotizacion.detalles.forEach(det => {
    const item = getItem(det.id_item_detalle);
    if (!item) return;
    const subtotal = det.cantidad_detalle * det.precio_unitario_detalle;

    const li = document.createElement('li');
    li.className = 'quote-item';
    li.innerHTML = `
      <div class="quote-item-info">
        <span class="cat-badge cat-badge--${item.tipo_item.toLowerCase()} cat-badge--sm">
          ${TIPO_LABEL[item.tipo_item]}
        </span>
        <div class="quote-item-name">${item.nombre_item}</div>
        ${det.observaciones_detalle ? `<div class="quote-item-obs">${det.observaciones_detalle}</div>` : ''}
        <div class="quote-item-unit">${formatCOP(det.precio_unitario_detalle)} ${UNIDAD_SUFIJO[item.unidad_venta_item] || 'c/u'}</div>
      </div>
      <div class="quote-item-actions">
        <div class="cat-stepper cat-stepper--sm" role="group" aria-label="Cantidad">
          <button type="button" class="cat-step-btn" data-action="menos" aria-label="Disminuir">−</button>
          <span class="quote-item-qty">${det.cantidad_detalle}</span>
          <button type="button" class="cat-step-btn" data-action="mas" aria-label="Aumentar">+</button>
        </div>
        <div class="quote-item-subtotal">${formatCOP(subtotal)}</div>
        <button type="button" class="quote-item-remove" aria-label="Quitar ${item.nombre_item}">
          <i class="ti ti-trash" aria-hidden="true"></i>
        </button>
      </div>
    `;

    li.querySelector('[data-action="menos"]').addEventListener('click', () => {
      const res = actualizarCantidad(item.id_item, det.cantidad_detalle - 1);
      if (res && res.ok === false) showToast(res.msg, 'error');
      renderCatalogo(); renderCotizacion();
    });
    li.querySelector('[data-action="mas"]').addEventListener('click', () => {
      const res = actualizarCantidad(item.id_item, det.cantidad_detalle + 1);
      if (res && res.ok === false) { showToast(res.msg, 'error'); return; }
      renderCatalogo(); renderCotizacion();
    });
    li.querySelector('.quote-item-remove').addEventListener('click', () => {
      quitarItemCotizacion(item.id_item);
      showToast(`"${item.nombre_item}" se quitó de tu cotización.`);
      renderCatalogo(); renderCotizacion();
    });

    lista.appendChild(li);
  });

  const t = calcularTotales();
  document.getElementById('quoteSubtotal').textContent = formatCOP(t.subtotal);
  document.getElementById('quoteDescuento').textContent = t.descuento > 0 ? '−' + formatCOP(t.descuento) : formatCOP(0);
  document.getElementById('quoteImpuesto').textContent = formatCOP(t.impuesto);
  document.getElementById('quoteTotal').textContent = formatCOP(t.total);

  const confirmBtn = document.getElementById('quoteConfirmBtn');
  confirmBtn.disabled = cotizacion.detalles.length === 0;
}

/**
 * Pantalla "¿qué quieres hacer con tu selección?" — se muestra al
 * pulsar "Finalizar". Si no hay sesión, se pide iniciar sesión (el
 * carrito local no se pierde: sigue guardado en su propia
 * localStorage independientemente del login).
 */
function mostrarPantallaTipo() {
  document.getElementById('quoteConfirmBtn').hidden = true;
  document.getElementById('quoteTipoScreen').hidden = false;

  const session = window.CPC && CPC.getSession ? CPC.getSession() : null;
  document.getElementById('quoteLoginPrompt').hidden = !!session;
  document.getElementById('quoteTipoOpciones').hidden = !session;
}

function ocultarPantallaTipo() {
  document.getElementById('quoteTipoScreen').hidden = true;
  document.getElementById('quoteConfirmBtn').hidden = false;
}

/**
 * Pantalla final de confirmación — el texto cambia según el camino
 * elegido (cotización guardada vs. reserva confirmada). Bloquea el
 * carrito local (estado_cotizacion='confirmado') igual que hacía la
 * función original, para que los cupos ya consumidos no se liberen.
 */
function mostrarConfirmacion({ tipo, idMostrado, metodo, totales }) {
  const titleEl = document.getElementById('quoteConfirmTitle');
  const subEl = document.getElementById('quoteConfirmSub');
  const metodoRow = document.getElementById('quoteVentaMetodoRow');
  const verViajeBtn = document.getElementById('quoteVerViajeBtn');

  if (tipo === 'reserva') {
    titleEl.textContent = '¡Reserva confirmada!';
    subEl.textContent = 'Tu cupo quedó reservado. Puedes ver el estado de tu viaje y tus boletas en tu portal.';
    document.getElementById('quoteVentaIdLabel').textContent = 'N.º de reserva';
    metodoRow.hidden = false;
    document.getElementById('quoteVentaMetodo').textContent = metodo;

    // El portal al que se manda depende del rol de la sesión activa:
    // estudiante → mi-viaje.html (plan de grado), cliente → mi-cuenta.html
    // (perfil + historial). Si no hay sesión (no debería pasar en este
    // punto del flujo), se oculta el botón por seguridad.
    const session = window.CPC && CPC.getSession ? CPC.getSession() : null;
    const db = window.CPC && CPC.loadDB ? CPC.loadDB() : null;
    const usuario = session && db ? db.usuarios.find(u => u.id_usuario === session.id_usuario) : null;
    const role = usuario && window.CPC.determineRole ? CPC.determineRole(usuario) : null;

    if (role === 'estudiante') {
      verViajeBtn.href = 'mi-viaje.html';
      verViajeBtn.innerHTML = '<i class="ti ti-map-pin"></i> Ver mi viaje';
      verViajeBtn.hidden = false;
    } else if (role === 'cliente') {
      verViajeBtn.href = 'mi-cuenta.html';
      verViajeBtn.innerHTML = '<i class="ti ti-user"></i> Ver mi cuenta';
      verViajeBtn.hidden = false;
    } else {
      verViajeBtn.hidden = true;
    }
  } else {
    titleEl.textContent = '¡Cotización guardada!';
    subEl.textContent = 'La guardamos en tu perfil. Un asesor de CPC Turismo te contactará para coordinar el pago y los detalles.';
    document.getElementById('quoteVentaIdLabel').textContent = 'Cotización #';
    metodoRow.hidden = true;
    verViajeBtn.hidden = true;
  }
  document.getElementById('quoteVentaId').textContent = idMostrado;
  document.getElementById('quoteVentaTotal').textContent = formatCOP(totales.total);

  cotizacion.estado_cotizacion = 'confirmado';
  guardarCotizacion();
  renderCotizacion();
}

function abrirPanelCotizacion() {
  document.getElementById('quotePanel').classList.add('is-open');
  document.getElementById('quoteOverlay').hidden = false;
  requestAnimationFrame(() => document.getElementById('quoteOverlay').classList.add('is-visible'));
  document.body.classList.add('quote-open');
}
function cerrarPanelCotizacion() {
  document.getElementById('quotePanel').classList.remove('is-open');
  document.getElementById('quoteOverlay').classList.remove('is-visible');
  document.body.classList.remove('quote-open');
  setTimeout(() => { document.getElementById('quoteOverlay').hidden = true; }, 300);
}

/* ════════════════════════════════════════════════════
   5b. MODAL "VER MÁS DETALLES"
   Reutiliza el patrón visual del modal de información de
   index.html (clases .info-modal-*, ver css/style.css), pero
   con su propio overlay (#catDetailModal) y contenido armado
   dinámicamente a partir del ítem del catálogo.
════════════════════════════════════════════════════ */

function detalleFactsPorTipo(item) {
  const e = item.ext;
  switch (item.tipo_item) {
    case 'PLAN': {
      const hotelIncluido = e.id_hotel_incluido_plan ? getItem(e.id_hotel_incluido_plan) : null;
      const facts = [
        { icon: 'ti-calendar-time', label: `${e.duracion_dias_plan} días`, sub: 'Duración del plan' },
        { icon: 'ti-plane', label: e.medio_transporte_plan, sub: 'Transporte incluido' },
        { icon: 'ti-tools-kitchen-2', label: e.alimentacion_plan, sub: 'Alimentación' },
        { icon: 'ti-users', label: `${CUPOS_DISPONIBLES[item.id_item] ?? e.cupos_plan} cupos`, sub: 'Disponibles ahora' }
      ];
      if (hotelIncluido) facts.push({ icon: 'ti-building', label: hotelIncluido.nombre_item, sub: 'Hotel incluido en el plan' });
      return facts;
    }
    case 'HOTEL':
      return [
        { icon: 'ti-star', label: `${e.categoria_estrellas_hotel} estrellas`, sub: 'Categoría del hotel' },
        { icon: 'ti-bed', label: e.tipo_habitacion_hotel, sub: 'Tipo de habitación' },
        { icon: 'ti-map-pin', label: e.ubicacion_hotel, sub: 'Ubicación' },
        { icon: 'ti-user', label: formatCOP(e.precio_persona_hotel || 0), sub: 'Precio por persona adicional' }
      ];
    case 'ACTIVIDAD':
      return [
        { icon: 'ti-clock', label: e.duracion_actividad, sub: 'Duración de la actividad' }
      ];
    case 'TRANSPORTE':
      return [
        { icon: 'ti-route', label: `${e.origen_transporte} → ${e.destino_transporte}`, sub: e.tipo_transporte || 'Ruta' },
        { icon: 'ti-users', label: `Hasta ${e.capacidad_pasajeros_transporte} pax`, sub: 'Capacidad del vehículo' }
      ];
    case 'EXTRA': {
      const facts = [
        { icon: 'ti-tag', label: e.categoria_extra, sub: 'Categoría' },
        { icon: 'ti-info-circle', label: e.detalle_extra || 'Sin detalle adicional', sub: 'Detalle' }
      ];
      if (e.dias_vigencia_extra) facts.push({ icon: 'ti-calendar-event', label: `${e.dias_vigencia_extra} días`, sub: 'Vigencia' });
      return facts;
    }
    default:
      return [];
  }
}

(function initDetalleModal() {
  const overlay = document.getElementById('catDetailModal');
  if (!overlay) return;

  const closeBtn = document.getElementById('catDetailClose');
  const imgEl = document.getElementById('catDetailImg');
  const tagEl = document.getElementById('catDetailTag');
  const cuposEl = document.getElementById('catDetailCupos');
  const titleEl = document.getElementById('catDetailTitle');
  const destinoEl = document.getElementById('catDetailDestinoText');
  const descEl = document.getElementById('catDetailDesc');
  const factsEl = document.getElementById('catDetailFacts');
  const amenidadesEl = document.getElementById('catDetailAmenidades');
  const priceEl = document.getElementById('catDetailPrice');
  const priceUnitEl = document.getElementById('catDetailPriceUnit');
  const stepInput = document.getElementById('catDetailStep');
  const addBtn = document.getElementById('catDetailAddBtn');

  let currentItem = null;

  function pintarImagen(item) {
    const src = (item.imagen_item || '').trim();
    imgEl.className = 'info-modal-img cat-card-img--' + item.tipo_item.toLowerCase();
    const iconoHTML = `<i class="ti ${TIPO_ICON[item.tipo_item]} cat-card-img-fallback-icon" aria-hidden="true"></i>`;

    if (!src) {
      imgEl.classList.add('cat-card-img--placeholder');
      imgEl.innerHTML = iconoHTML;
      return;
    }
    // Un solo <img> real (con decode asíncrono) en vez de "background-image"
    // + un new Image() de verificación aparte: eso pedía el archivo dos
    // veces y forzaba una decodificación síncrona en el hilo principal,
    // que era la causa del lag al abrir el modal. Si la ruta falla,
    // catImgError() cae al mismo ícono de respaldo que usan las cards.
    imgEl.innerHTML = iconoHTML
      + `<img src="${src}" alt="${item.nombre_item}" decoding="async" onerror="catImgError(this)">`;
  }

  function abrir(item) {
    currentItem = item;
    const agotado = item.tipo_item === 'PLAN' && CUPOS_DISPONIBLES[item.id_item] <= 0;

    tagEl.innerHTML = `<i class="ti ${TIPO_ICON[item.tipo_item]}" aria-hidden="true"></i> ${TIPO_LABEL[item.tipo_item]}`;
    titleEl.textContent = item.nombre_item;
    destinoEl.textContent = getDestinoNombre(item.id_destino_item);
    descEl.textContent = item.descripcion_item;
    pintarImagen(item);

    factsEl.innerHTML = detalleFactsPorTipo(item).map(f => `
      <div class="info-fact">
        <div class="info-fact-icon"><i class="ti ${f.icon}" aria-hidden="true"></i></div>
        <div class="info-fact-text">
          <strong>${f.label}</strong>
          <span>${f.sub}</span>
        </div>
      </div>
    `).join('');

    amenidadesEl.innerHTML = amenidadesHotel(item);
    cuposEl.innerHTML = badgeDisponibilidad(item);
    cuposEl.hidden = !cuposEl.innerHTML.trim();

    priceEl.textContent = formatCOP(item.precio_base_item);
    priceUnitEl.textContent = UNIDAD_SUFIJO[item.unidad_venta_item] || '';
    stepInput.value = 1;
    addBtn.disabled = agotado;
    addBtn.innerHTML = agotado
      ? '<i class="ti ti-ban" aria-hidden="true"></i> Agotado'
      : '<i class="ti ti-shopping-cart-plus" aria-hidden="true"></i> Agregar a mi cotización';

    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => { overlay.style.opacity = '1'; });
  }

  function cerrar() {
    overlay.style.opacity = '0';
    setTimeout(() => {
      overlay.hidden = true;
      document.body.style.overflow = '';
      currentItem = null;
    }, 350);
  }

  document.getElementById('catDetailMenos').addEventListener('click', () => {
    stepInput.value = Math.max(1, Number(stepInput.value) - 1);
  });
  document.getElementById('catDetailMas').addEventListener('click', () => {
    stepInput.value = Math.min(99, Number(stepInput.value) + 1);
  });

  addBtn.addEventListener('click', () => {
    if (!currentItem || addBtn.disabled) return;
    const cantidad = Math.max(1, Number(stepInput.value) || 1);
    const res = agregarItemCotizacion(currentItem.id_item, cantidad, '');
    if (!res.ok) { showToast(res.msg, 'error'); return; }
    showToast(`"${currentItem.nombre_item}" añadido a tu cotización.`);
    cerrar();
    renderCatalogo();
    renderCotizacion();
    abrirPanelCotizacion();
  });

  closeBtn.addEventListener('click', cerrar);
  overlay.addEventListener('click', e => { if (e.target === overlay) cerrar(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !overlay.hidden) cerrar(); });

  window.abrirDetalleItem = abrir;
})();

/* ════════════════════════════════════════════════════
   6. INICIALIZACIÓN
════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', async () => {

  // Espera a que cpc-seed.js termine de leer /data/*.json antes de traer
  // los datos reales (destinos + catálogo + métodos de pago) desde la
  // misma "BD" que administra admin.html, y antes de pintar nada.
  try {
    await CPC.ready;
  } catch (e) {
    showToast('No se pudieron cargar los datos del catálogo. Verifica que el sitio se esté sirviendo con un servidor local.', 'error');
  }
  sincronizarConAdmin();
  restaurarCuposDeCotizacion();

  // Poblar el select de método de pago desde la tabla `metodos_pagos`
  const metodoPagoSelect = document.getElementById('quoteMetodoPago');
  if (metodoPagoSelect) {
    const db = CPC.loadDB();
    (db.metodos_pagos || []).forEach(m => {
      const opt = document.createElement('option');
      opt.value = m.nombre_metodo;
      opt.textContent = m.nombre_metodo;
      metodoPagoSelect.appendChild(opt);
    });
  }

  // Poblar el select de destinos desde la tabla `destinos`
  const destinoSelect = document.getElementById('catDestinoSelect');
  if (destinoSelect) {
    DESTINOS.filter(d => d.estado_destino === 'activo').forEach(d => {
      const opt = document.createElement('option');
      opt.value = String(d.id_destino);
      opt.textContent = d.nombre_destino;
      destinoSelect.appendChild(opt);
    });
    destinoSelect.addEventListener('change', () => {
      state.destino = destinoSelect.value;
      renderCatalogo();
    });
  }

  // Filtros por tipo
  document.querySelectorAll('.cat-toolbar .planes-filtro').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.cat-toolbar .planes-filtro').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.tipo = btn.dataset.filtro;
      renderCatalogo();
    });
  });

  // Búsqueda
  const searchInput = document.getElementById('catSearch');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      state.q = searchInput.value;
      renderCatalogo();
    });
  }

  // Foco en un solo plan cuando se llega desde "Ver este plan" en el
  // home (index.html), con un link tipo catalogo.html?item=2
  const params = new URLSearchParams(location.search);
  const focusParam = params.get('item');
  const focusBanner = document.getElementById('catFocusBanner');
  if (focusParam && !Number.isNaN(Number(focusParam))) {
    state.focusId = Number(focusParam);
    if (focusBanner) focusBanner.hidden = false;
  }
  const focusClearBtn = document.getElementById('catFocusClear');
  if (focusClearBtn) {
    focusClearBtn.addEventListener('click', () => {
      state.focusId = null;
      if (focusBanner) focusBanner.hidden = true;
      history.replaceState(null, '', location.pathname);
      renderCatalogo();
    });
  }

  // Panel de cotización — abrir/cerrar
  document.getElementById('quoteFab').addEventListener('click', abrirPanelCotizacion);
  document.getElementById('quoteClose').addEventListener('click', cerrarPanelCotizacion);
  document.getElementById('quoteOverlay').addEventListener('click', cerrarPanelCotizacion);

  // Código de descuento
  const codigoForm = document.getElementById('quoteCodigoForm');
  if (codigoForm) {
    codigoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('quoteCodigoInput');
      const codigo = input.value.trim().toUpperCase();
      if (!codigo) return;
      if (CODIGOS_DESCUENTO[codigo]) {
        cotizacion.codigo_descuento = codigo;
        guardarCotizacion();
        showToast(`Código "${codigo}" aplicado: ${CODIGOS_DESCUENTO[codigo] * 100}% de descuento.`);
      } else {
        showToast('Ese código de descuento no es válido.', 'error');
      }
      renderCotizacion();
      input.value = '';
    });
  }

  // Vaciar cotización
  document.getElementById('quoteClearBtn').addEventListener('click', () => {
    if (cotizacion.detalles.length === 0) return;
    if (!confirm('¿Vaciar tu cotización actual? Esta acción no se puede deshacer.')) return;
    vaciarCotizacion();
    renderCatalogo();
    renderCotizacion();
    showToast('Tu cotización se vació correctamente.');
  });

  // Confirmar cotización → elegir método de pago
  document.getElementById('quoteConfirmBtn').addEventListener('click', () => {
    if (cotizacion.detalles.length === 0) return;
    mostrarPantallaTipo();
  });

  // Pantalla "¿qué quieres hacer con tu selección?"
  document.getElementById('quoteTipoBack').addEventListener('click', ocultarPantallaTipo);

  document.getElementById('quoteTipoCotizarBtn').addEventListener('click', () => {
    const session = window.CPC && CPC.getSession ? CPC.getSession() : null;
    if (!session) return; // el botón no debería ser visible sin sesión
    const res = finalizarComoCotizacion(session.id_usuario);
    if (!res.ok) { showToast(res.msg, 'error'); return; }
    mostrarConfirmacion({
      tipo: 'cotizacion',
      idMostrado: res.id_cotizacion,
      totales: res.totales
    });
  });

  document.getElementById('quoteTipoReservarBtn').addEventListener('click', () => {
    document.getElementById('quoteTipoScreen').hidden = true;
    document.getElementById('quotePagoScreen').hidden = false;
    const fechaInput = document.getElementById('quoteFechaViaje');
    const hoyStr = new Date().toISOString().slice(0, 10);
    fechaInput.min = hoyStr;
    if (!fechaInput.value) fechaInput.value = hoyStr;
  });

  document.getElementById('quotePagoBack').addEventListener('click', () => {
    document.getElementById('quotePagoScreen').hidden = true;
    mostrarPantallaTipo();
  });

  const pagoForm = document.getElementById('quotePagoForm');
  if (pagoForm) {
    pagoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const session = window.CPC && CPC.getSession ? CPC.getSession() : null;
      if (!session) return;
      const metodo = document.getElementById('quoteMetodoPago').value;
      const fecha = document.getElementById('quoteFechaViaje').value;
      if (!fecha) { showToast('Elige una fecha de inicio para tu viaje.', 'error'); return; }

      const res = finalizarComoReserva(session.id_usuario, metodo, fecha);
      if (!res.ok) { showToast(res.msg, 'error'); return; }
      mostrarConfirmacion({
        tipo: 'reserva',
        idMostrado: res.id_venta,
        metodo,
        totales: res.totales
      });
    });
  }

  // Nueva cotización tras confirmar
  document.getElementById('quoteNuevaBtn').addEventListener('click', () => {
    cotizacion = cotizacionPorDefecto();
    guardarCotizacion();
    document.getElementById('quotePagoScreen').hidden = true;
    document.getElementById('quoteTipoScreen').hidden = true;
    document.getElementById('quoteConfirmBtn').hidden = false;
    renderCatalogo();
    renderCotizacion();
  });

  // Mantener resaltado el link "Catálogo" del nav (esta es una página aparte)
  window.addEventListener('scroll', () => {
    document.querySelectorAll('.nav-link, .mobile-link').forEach(l => {
      l.classList.toggle('active', l.dataset.section === 'catalogo');
    });
  }, { passive: true });

  renderCatalogo();
  renderCotizacion();
});