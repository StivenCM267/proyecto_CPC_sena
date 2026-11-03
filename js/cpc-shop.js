/**
 * CPC TURISMO — cpc-shop.js
 * Motor compartido de catálogo + carrito + reserva.
 * Lo usan: catalogo.html, plan.html, armar-plan.html y reservar.html.
 *
 * Carga después de main.js y cpc-seed.js. Expone `CPCShop`.
 *
 * El carrito se guarda en localStorage con la MISMA clave y forma que usaba
 * catalogo.js (cpc_cotizacion_v1), así que un carrito existente sigue valiendo:
 *   { estado_cotizacion, id_destino_principal_cotizacion, codigo_descuento,
 *     detalles: [{ id_item_detalle, cantidad_detalle, precio_unitario_detalle,
 *                  observaciones_detalle }],
 *     meta: { origen, nombre, personas, dias, fecha_salida }   ← nuevo, opcional }
 *
 * // TODO backend: reservar() y guardarCotizacion() son las funciones que deben
 * reemplazarse por llamadas a la API (POST /api/reservas). El resto no cambia.
 */
'use strict';

const CPCShop = (() => {

  const KEY = 'cpc_cotizacion_v1';
  const IVA = 19.00;                         // cotizaciones.porcentaje_impuesto_cotizacion
  const ABONO_PORCENTAJE = 0.30;             // abono mínimo para retener el cupo
  const WHATSAPP_URL = 'https://w.app/k0myt7';

  const TIPO_LABEL = { PLAN: 'Plan', HOTEL: 'Hotel', ACTIVIDAD: 'Actividad', TRANSPORTE: 'Transporte', EXTRA: 'Extra' };
  const TIPO_ICON  = { PLAN: 'ti-map-2', HOTEL: 'ti-building', ACTIVIDAD: 'ti-trekking', TRANSPORTE: 'ti-car', EXTRA: 'ti-shield-check' };
  const UNIDAD_SUFIJO = { unico: '', por_persona: '/persona', por_noche: '/noche', por_dia: '/día' };

  const S = { db: null, items: [], destinos: [], codigos: {} };

  /* ── Utilidades ──────────────────────────────────── */
  const nextId = (lista, pk) => lista.reduce((m, r) => Math.max(m, Number(r[pk]) || 0), 0) + 1;
  const pad = n => String(n).padStart(2, '0');
  function nowSQL() {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }
  const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hoyISO = () => toISO(new Date());
  function sumarDias(iso, n) {
    const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return toISO(d);
  }

  /** { ext_x_plan: 1 } → item.ext.x_plan (igual que usaba catalogo.js) */
  function mapItem(item) {
    const base = {}, ext = {};
    Object.keys(item).forEach(k => k.startsWith('ext_') ? (ext[k.slice(4)] = item[k]) : (base[k] = item[k]));
    base.ext = ext;
    return base;
  }

  /* ── Datos ───────────────────────────────────────── */
  function sync() {
    S.db = CPC.loadDB();
    S.destinos = S.db.destinos || [];
    S.items = (S.db.catalogo_items || []).map(mapItem);
    S.codigos = {};
    (S.db.codigos_descuento || []).forEach(c => { S.codigos[c.codigo] = c.porcentaje_descuento; });
  }

  async function init() {
    try { await CPC.ready; } catch (e) { console.error('CPC: no se pudieron cargar los datos de /data.', e); }
    sync();
    return S;
  }

  const getItem = id => S.items.find(i => i.id_item === Number(id));
  const getDestino = id => S.destinos.find(d => d.id_destino === Number(id));
  function destinoNombre(id) {
    if (id == null) return 'Todos los destinos';
    const d = getDestino(id);
    return d ? d.nombre_destino : '—';
  }
  /** Nombre corto: "Cartagena de Indias, Bolívar" → "Cartagena de Indias" */
  const destinoCorto = id => destinoNombre(id).split(',')[0];

  const activos = () => S.items.filter(i => i.estado_item !== 'inactivo');
  function listar({ tipo, destino } = {}) {
    return activos().filter(i =>
      (!tipo || i.tipo_item === tipo) &&
      (destino == null || i.id_destino_item == null || Number(i.id_destino_item) === Number(destino)));
  }
  const destinosConPlanes = () => S.destinos.filter(d => d.estado_destino === 'activo' && listar({ tipo: 'PLAN', destino: d.id_destino }).some(p => p.id_destino_item === d.id_destino));

  /* ── Planes: campos enriquecidos (texto simple, editable desde el admin) ── */
  const lineas = txt => String(txt || '').split('\n').map(s => s.trim()).filter(Boolean);
  const duracion = plan => Number(plan.ext.duracion_dias_plan) || 1;
  const noches = plan => Math.max(duracion(plan) - 1, 1);

  const itinerario = plan => lineas(plan.ext.itinerario_plan).map((l, i) => {
    const [titulo, ...resto] = l.split('|');
    return { dia: i + 1, titulo: titulo.trim(), descripcion: resto.join('|').trim() };
  });
  const incluye = plan => lineas(plan.ext.incluye_plan);
  const noIncluye = plan => lineas(plan.ext.no_incluye_plan);

  function imagen(item) {
    if (item && item.imagen_item) return item.imagen_item;
    const d = item && getDestino(item.id_destino_item);
    return (d && d.imagen_destino && !/^destinos\//.test(d.imagen_destino)) ? d.imagen_destino : 'imagenes/fondo-borroso.webp';
  }
  function galeria(plan) {
    const g = lineas(plan.ext.galeria_plan);
    if (!g.length) g.push(imagen(plan));
    return g;
  }
  const hotelDe = plan => plan.ext.id_hotel_incluido_plan ? getItem(plan.ext.id_hotel_incluido_plan) : null;
  const transporteDe = plan => plan.ext.id_transporte_incluido_plan ? getItem(plan.ext.id_transporte_incluido_plan) : null;
  const actividadesDe = plan => String(plan.ext.ids_actividades_plan || '').split(',').map(s => getItem(s.trim())).filter(Boolean);

  /* ── Carrito ─────────────────────────────────────── */
  const carritoVacio = () => ({ estado_cotizacion: 'abierto', id_destino_principal_cotizacion: null, codigo_descuento: null, detalles: [], meta: {} });
  let cache = null;

  function cargar() {
    try {
      const raw = localStorage.getItem(KEY);
      const c = raw ? JSON.parse(raw) : carritoVacio();
      if (!Array.isArray(c.detalles)) c.detalles = [];
      if (!c.meta) c.meta = {};
      return c;
    } catch (e) { return carritoVacio(); }
  }
  function carrito() { if (!cache) cache = cargar(); return cache; }
  function guardar() {
    localStorage.setItem(KEY, JSON.stringify(cache));
    document.dispatchEvent(new CustomEvent('cpc:cart'));
  }
  /** Relee desde localStorage (por si otra pestaña lo cambió) */
  function refrescar() { cache = cargar(); return cache; }

  const cantidadEnCarrito = id => { const d = carrito().detalles.find(x => x.id_item_detalle === Number(id)); return d ? d.cantidad_detalle : 0; };
  const totalUnidades = () => carrito().detalles.length;
  const cupos = item => item.tipo_item === 'PLAN' ? Math.max((Number(item.ext.cupos_plan) || 0) - cantidadEnCarrito(item.id_item), 0) : Infinity;

  /** Agrega (o suma) una línea. Valida existencia, estado y cupos del plan. */
  function agregar(id, cantidad = 1, observacion = '') {
    const item = getItem(id);
    if (!item) return { ok: false, msg: 'El ítem indicado no existe en el catálogo.' };
    if (item.estado_item === 'inactivo') return { ok: false, msg: 'Este servicio no está disponible actualmente.' };
    const c = carrito();
    if (c.estado_cotizacion !== 'abierto') { cache = carritoVacio(); return agregar(id, cantidad, observacion); }
    if (item.tipo_item === 'PLAN') {
      const libres = (Number(item.ext.cupos_plan) || 0) - cantidadEnCarrito(id);
      if (libres < cantidad) return { ok: false, msg: `No hay cupos suficientes para este plan (quedan ${Math.max(libres, 0)}).` };
    }
    const ex = c.detalles.find(d => d.id_item_detalle === item.id_item);
    if (ex) { ex.cantidad_detalle += cantidad; if (observacion) ex.observaciones_detalle = observacion; }
    else c.detalles.push({ id_item_detalle: item.id_item, cantidad_detalle: cantidad, precio_unitario_detalle: item.precio_base_item, observaciones_detalle: observacion || '' });
    if (c.id_destino_principal_cotizacion == null && item.id_destino_item != null) c.id_destino_principal_cotizacion = item.id_destino_item;
    guardar();
    return { ok: true };
  }
  function quitar(id) {
    const c = carrito();
    c.detalles = c.detalles.filter(d => d.id_item_detalle !== Number(id));
    if (!c.detalles.length) { c.id_destino_principal_cotizacion = null; c.meta = {}; }
    guardar();
  }
  function cambiarCantidad(id, nueva) {
    const c = carrito(); const d = c.detalles.find(x => x.id_item_detalle === Number(id));
    if (!d) return { ok: false };
    if (nueva < 1) { quitar(id); return { ok: true }; }
    const item = getItem(id);
    if (item && item.tipo_item === 'PLAN' && nueva > (Number(item.ext.cupos_plan) || 0)) return { ok: false, msg: `Solo quedan ${item.ext.cupos_plan} cupos para este plan.` };
    d.cantidad_detalle = Math.min(nueva, 999); guardar(); return { ok: true };
  }
  function cambiarObservacion(id, texto) {
    const d = carrito().detalles.find(x => x.id_item_detalle === Number(id));
    if (d) { d.observaciones_detalle = String(texto || '').slice(0, 255); guardar(); }
  }
  function vaciar() { cache = carritoVacio(); guardar(); }
  /** Reemplaza todo el carrito (lo usa el armador de planes) */
  function reemplazar(lineasNuevas, meta) {
    cache = carritoVacio();
    lineasNuevas.forEach(l => {
      const item = getItem(l.id);
      if (!item) return;
      cache.detalles.push({ id_item_detalle: item.id_item, cantidad_detalle: l.cantidad, precio_unitario_detalle: item.precio_base_item, observaciones_detalle: l.obs || '' });
      if (cache.id_destino_principal_cotizacion == null && item.id_destino_item != null) cache.id_destino_principal_cotizacion = item.id_destino_item;
    });
    cache.meta = meta || {};
    guardar();
  }
  function setMeta(parcial) { carrito().meta = Object.assign({}, carrito().meta, parcial); guardar(); }
  function aplicarCodigo(codigo) {
    const cod = String(codigo || '').trim().toUpperCase();
    if (!cod) return { ok: false, msg: 'Escribe un código.' };
    if (!S.codigos[cod]) return { ok: false, msg: 'Ese código de descuento no es válido.' };
    carrito().codigo_descuento = cod; guardar();
    return { ok: true, porcentaje: S.codigos[cod] };
  }
  function quitarCodigo() { carrito().codigo_descuento = null; guardar(); }

  /** Mismo cálculo que trg_cotizacion_calcular_totales */
  function totales() {
    const c = carrito();
    const subtotal = c.detalles.reduce((a, d) => a + d.cantidad_detalle * d.precio_unitario_detalle, 0);
    const pct = c.codigo_descuento ? (S.codigos[c.codigo_descuento] || 0) : 0;
    const descuento = Math.round(subtotal * pct * 100) / 100;
    const impuesto = Math.round((subtotal - descuento) * IVA) / 100;
    return { subtotal, descuento, impuesto, total: subtotal - descuento + impuesto, porcentajeDescuento: pct };
  }

  /** Duración del viaje en días: la del plan más largo, o la elegida en el armador */
  function duracionCarrito() {
    const c = carrito();
    if (c.meta && Number(c.meta.dias) > 0) return Number(c.meta.dias);
    let dias = 1;
    c.detalles.forEach(d => { const it = getItem(d.id_item_detalle); if (it && it.tipo_item === 'PLAN') dias = Math.max(dias, duracion(it)); });
    return dias;
  }

  /* ── Sesión y usuarios ───────────────────────────── */
  const sesion = () => (window.CPC && CPC.getSession) ? CPC.getSession() : null;
  function usuarioActual() {
    const s = sesion(); if (!s) return null;
    return (S.db.usuarios || []).find(u => u.id_usuario === s.id_usuario) || null;
  }

  /** Busca/crea el usuario dueño de la reserva. Con sesión usa el de la sesión;
   *  sin sesión crea (o reutiliza) una cuenta "invitado" con rol cliente. */
  function resolverUsuario(db, invitado) {
    const s = sesion();
    if (s) {
      const u = db.usuarios.find(x => x.id_usuario === s.id_usuario);
      if (u) return { ok: true, user: u, creado: false };
    }
    const correo = String(invitado.correo || '').trim().toLowerCase();
    const existente = db.usuarios.find(u => u.correo_usuario.toLowerCase() === correo);
    if (existente && !existente.es_invitado) {
      return { ok: false, code: 'correo_existente', msg: 'Este correo ya tiene una cuenta. Inicia sesión para continuar con tu reserva.' };
    }
    if (existente) {      // invitado que vuelve a reservar: actualiza sus datos
      existente.nombres_usuario = invitado.nombres;
      existente.telefono_usuario = invitado.telefono;
      existente.tipo_documento_usuario = invitado.tipo_doc;
      existente.numero_documento_usuario = invitado.numero_doc;
      return { ok: true, user: existente, creado: false };
    }
    const user = {
      id_usuario: nextId(db.usuarios, 'id_usuario'),
      nombres_usuario: invitado.nombres,
      correo_usuario: correo,
      contrasena_usuario: '',                        // sin contraseña hasta que el viajero cree su cuenta
      telefono_usuario: invitado.telefono,
      tipo_documento_usuario: invitado.tipo_doc,
      numero_documento_usuario: invitado.numero_doc,
      id_rol_usuario: 2,
      id_estado_usuario: 1,
      id_colegio_usuario: null,
      id_curso_pertenece_usuario: null,
      fecha_registro_usuario: nowSQL(),
      es_invitado: true
    };
    db.usuarios.push(user);
    return { ok: true, user, creado: true };
  }

  /** Convierte la cuenta invitada en cuenta normal (el viajero define su contraseña) */
  function activarCuenta(id_usuario, clave) {
    const db = CPC.loadDB();
    const u = db.usuarios.find(x => x.id_usuario === Number(id_usuario));
    if (!u) return { ok: false, msg: 'No se encontró la cuenta.' };
    u.contrasena_usuario = clave;       // TODO backend: hashear (bcrypt) en el servidor
    delete u.es_invitado;
    CPC.saveDB(db);
    CPC.setSession(u.id_usuario);
    return { ok: true, user: u };
  }

  /* ── Persistencia: cotización o reserva ──────────── */
  /**
   * @param opts.modalidad  'cotizar' | 'despues' | 'abono' | 'total'
   * @param opts.invitado   { nombres, correo, telefono, tipo_doc, numero_doc } (solo sin sesión)
   * @param opts.metodo     nombre del método de pago
   * @param opts.fecha      'YYYY-MM-DD' (fecha de salida; no aplica a 'cotizar')
   */
  function confirmar(opts) {
    const c = carrito();
    if (!c.detalles.length) return { ok: false, msg: 'Tu selección está vacía.' };
    const db = CPC.loadDB();
    const modalidad = opts.modalidad;
    const esReserva = modalidad !== 'cotizar';

    if (esReserva) {
      if (!opts.fecha || opts.fecha <= hoyISO()) return { ok: false, msg: 'Elige una fecha de salida posterior a hoy.' };
      for (const d of c.detalles) {         // cupos reales (los planes descuentan de la BD)
        const it = db.catalogo_items.find(x => x.id_item === d.id_item_detalle);
        if (it && it.tipo_item === 'PLAN' && (Number(it.ext_cupos_plan) || 0) < d.cantidad_detalle) {
          return { ok: false, msg: `El plan "${it.nombre_item}" ya no tiene cupos suficientes (quedan ${it.ext_cupos_plan}).` };
        }
      }
    }

    const ru = resolverUsuario(db, opts.invitado || {});
    if (!ru.ok) return ru;
    const user = ru.user;
    const tot = totales();

    const id_cotizacion = nextId(db.cotizaciones, 'id_cotizacion');
    db.cotizaciones.push({
      id_cotizacion, id_usuario_cotizacion: user.id_usuario,
      id_destino_principal_cotizacion: c.id_destino_principal_cotizacion,
      estado_cotizacion: esReserva ? 'confirmado' : 'abierto',
      porcentaje_impuesto_cotizacion: IVA,
      subtotal_cotizacion: tot.subtotal, descuento_cotizacion: tot.descuento,
      impuesto_cotizacion: tot.impuesto, total_cotizacion: tot.total,
      fecha_creacion_cotizacion: nowSQL()
    });

    let det = nextId(db.detalles_ventas, 'id_detalle_venta');
    const detalles = c.detalles.map(d => {
      const row = {
        id_detalle_venta: det++, id_cotizacion_detalle: id_cotizacion, id_item_detalle: d.id_item_detalle,
        cantidad_detalle: d.cantidad_detalle, precio_unitario_detalle: d.precio_unitario_detalle,
        descuento_detalle: 0, observaciones_detalle: d.observaciones_detalle || '', fecha_agregado_detalle: nowSQL()
      };
      db.detalles_ventas.push(row); return row;
    });

    const resultado = { ok: true, tipo: esReserva ? 'reserva' : 'cotizacion', id_cotizacion, totales: tot, usuario: user, usuarioNuevo: ru.creado || !!user.es_invitado, modalidad };

    if (esReserva) {
      const metodo = db.metodos_pagos.find(m => m.nombre_metodo === opts.metodo) || db.metodos_pagos[0];
      const pagaTotal = modalidad === 'total';
      const abona = modalidad === 'abono';
      const id_venta = nextId(db.ventas, 'id_venta');
      db.ventas.push({
        id_venta, id_cotizacion_venta: id_cotizacion, fecha_venta: nowSQL(), id_usuario_venta: user.id_usuario,
        id_metodo_pago_venta: metodo.id_metodo_pago,
        id_estado_venta: pagaTotal ? 3 : (abona ? 2 : 1),     // Pagado · Parcial · Pendiente
        id_colegio_venta: user.id_colegio_usuario || null
      });

      const inicio = opts.fecha, dias = duracionCarrito(), fin = sumarDias(inicio, Math.max(dias - 1, 0));
      let rid = nextId(db.reservas, 'id_reserva');
      detalles.forEach(d => db.reservas.push({ id_reserva: rid++, id_detalle_venta_reserva: d.id_detalle_venta, fecha_inicio_reserva: inicio, fecha_fin_reserva: fin, estado_reserva: 'confirmada' }));

      // Los planes descuentan cupos de verdad
      detalles.forEach(d => {
        const it = db.catalogo_items.find(x => x.id_item === d.id_item_detalle);
        if (it && it.tipo_item === 'PLAN') it.ext_cupos_plan = Math.max((Number(it.ext_cupos_plan) || 0) - d.cantidad_detalle, 0);
      });

      const valorPago = pagaTotal ? tot.total : (abona ? Math.round(tot.total * ABONO_PORCENTAJE) : 0);
      if (valorPago > 0) {
        db.abonos.push({ id_abono: nextId(db.abonos, 'id_abono'), fecha_abono: nowSQL(), valor_abono: valorPago, id_usuario_abono: user.id_usuario, id_venta_abono: id_venta });
      }
      let boleta = null;
      if (pagaTotal) {
        const idb = nextId(db.boletas, 'id_boleta');
        boleta = `CPC-${new Date().getFullYear()}-${String(idb).padStart(6, '0')}`;
        db.boletas.push({ id_boleta: idb, num_boleta: boleta, id_usuario_boleta: user.id_usuario });
      }
      Object.assign(resultado, { id_venta, metodo: metodo.nombre_metodo, valorPago, saldo: tot.total - valorPago, fechaInicio: inicio, fechaFin: fin, boleta });
    }

    CPC.saveDB(db);
    sync();
    cache = carritoVacio(); guardar();        // el carrito queda limpio tras confirmar
    return resultado;
  }

  return {
    KEY, IVA, ABONO_PORCENTAJE, WHATSAPP_URL, TIPO_LABEL, TIPO_ICON, UNIDAD_SUFIJO,
    init, sync, state: S,
    getItem, getDestino, destinoNombre, destinoCorto, listar, destinosConPlanes,
    duracion, noches, itinerario, incluye, noIncluye, imagen, galeria, hotelDe, transporteDe, actividadesDe,
    carrito, refrescar, agregar, quitar, cambiarCantidad, cambiarObservacion, vaciar, reemplazar, setMeta,
    aplicarCodigo, quitarCodigo, totales, duracionCarrito, cantidadEnCarrito, totalUnidades, cupos,
    sesion, usuarioActual, confirmar, activarCuenta, hoyISO, sumarDias, lineas
  };
})();


/* Resalta en el menú la sección indicada en <body data-nav="..."> (p. ej. "catalogo").
   Se reaplica al hacer scroll porque script.js recalcula el menú según el scroll. */
document.addEventListener('DOMContentLoaded', () => {
  const nav = document.body.dataset.nav;
  if (!nav) return;
  const marcar = () => document.querySelectorAll('.nav-link, .mobile-link').forEach(l => l.classList.toggle('active', l.dataset.section === nav));
  marcar();
  window.addEventListener('scroll', marcar, { passive: true });
});
