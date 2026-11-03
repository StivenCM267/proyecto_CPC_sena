/**
 * CPC TURISMO — mi-cuenta.js
 * Portal del cliente: perfil (con edición de teléfono) e historial de
 * cotizaciones/reservas. Lee y escribe en la misma "BD" compartida en
 * localStorage que usa el panel de admin (ver js/cpc-seed.js).
 */
'use strict';

const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

// formatCOP, formatDate y escapeHTML viven en js/main.js (cargado antes que este archivo)

document.addEventListener('DOMContentLoaded', async () => {
  // Espera a que cpc-seed.js termine de leer los .json de /data antes de
  // pedir la primera copia de la "BD" compartida.
  try {
    await CPC.ready;
  } catch (e) {
    console.error('CPC: no se pudieron cargar los datos iniciales desde /data.', e);
  }

  const session = CPC.getSession();
  if (!session) { window.location.href = 'login.html'; return; }

  const db = CPC.loadDB();
  const user = db.usuarios.find(u => u.id_usuario === session.id_usuario);
  if (!user) { CPC.clearSession(); window.location.href = 'login.html'; return; }

  const role = CPC.determineRole(user);
  if (role === 'admin') { window.location.href = 'admin.html'; return; }
  if (role === 'estudiante') { window.location.href = 'mi-viaje.html'; return; }

  // role === 'cliente' → mostrar el portal
  $('#mcGate').classList.add('admin-hidden');
  $('#mcShell').classList.remove('admin-hidden');

  $('#mcWelcome').textContent = `Hola, ${user.nombres_usuario.split(' ')[0]} 👋`;

  initTabs();
  renderTodo(db, user);
});

/* ════════════════════════════════════════════════════
   TABS
════════════════════════════════════════════════════ */
function initTabs() {
  const tabPerfil = $('#mcTabPerfilBtn');
  const tabHist   = $('#mcTabHistorialBtn');
  const panelPerfil = $('#mcPanelPerfil');
  const panelHist   = $('#mcPanelHistorial');

  function activar(tab) {
    const esPerfil = tab === 'perfil';
    tabPerfil.classList.toggle('active', esPerfil);
    tabHist.classList.toggle('active', !esPerfil);
    tabPerfil.setAttribute('aria-selected', String(esPerfil));
    tabHist.setAttribute('aria-selected', String(!esPerfil));
    panelPerfil.hidden = !esPerfil;
    panelHist.hidden = esPerfil;
  }

  tabPerfil.addEventListener('click', () => activar('perfil'));
  tabHist.addEventListener('click', () => activar('historial'));
}

/* ════════════════════════════════════════════════════
   RENDER GENERAL
════════════════════════════════════════════════════ */
function renderTodo(db, user) {
  renderStats(db, user);
  renderPerfil(db, user);
  renderHistorial(db, user);
}

function renderStats(db, user) {
  const cotizaciones = db.cotizaciones.filter(c => c.id_usuario_cotizacion === user.id_usuario);
  const ventas = db.ventas.filter(v => v.id_usuario_venta === user.id_usuario);
  $('#mcStatsBadge').innerHTML = `
    <div class="mc-stat"><div class="mc-stat-num">${cotizaciones.length}</div><div class="mc-stat-label">Cotizaciones</div></div>
    <div class="mc-stat"><div class="mc-stat-num">${ventas.length}</div><div class="mc-stat-label">Reservas</div></div>
  `;
}

/* ════════════════════════════════════════════════════
   PERFIL
════════════════════════════════════════════════════ */
const TIPO_DOC_LABEL = { CC: 'Cédula de ciudadanía', TI: 'Tarjeta de identidad', CE: 'Cédula de extranjería' };

function renderPerfil(db, user) {
  const iniciales = user.nombres_usuario.trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
  const desde = user.fecha_registro_usuario ? formatDate(user.fecha_registro_usuario) : '—';
  const estado = db.estados_usuario.find(e => e.id_estado_usuario === user.id_estado_usuario);

  $('#mcPanelPerfil').innerHTML = `
    <div class="mc-profile-card">
      <div class="mc-profile-head">
        <div class="mc-profile-avatar">${iniciales}</div>
        <div>
          <div class="mc-profile-head-name">${escapeHTML(user.nombres_usuario)}</div>
          <div class="mc-profile-head-since">Cliente desde ${desde}</div>
        </div>
      </div>

      <div class="mc-profile-grid">
        <div>
          <div class="mc-field-label"><i class="ti ti-mail"></i> Correo</div>
          <div class="mc-field-value">${escapeHTML(user.correo_usuario)}</div>
        </div>
        <div>
          <div class="mc-field-label"><i class="ti ti-phone"></i> Teléfono</div>
          <div class="mc-field-value" id="mcTelefonoActual">${escapeHTML(user.telefono_usuario || '—')}</div>
        </div>
        <div>
          <div class="mc-field-label"><i class="ti ti-id"></i> Documento</div>
          <div class="mc-field-value">${TIPO_DOC_LABEL[user.tipo_documento_usuario] || user.tipo_documento_usuario} ${escapeHTML(user.numero_documento_usuario || '')}</div>
        </div>
        <div>
          <div class="mc-field-label"><i class="ti ti-shield-check"></i> Estado de la cuenta</div>
          <div class="mc-field-value">${estado ? escapeHTML(estado.descripcion_estado) : '—'}</div>
        </div>
      </div>

      <div class="mc-profile-edit">
        <div class="mc-profile-edit-title">Actualizar teléfono de contacto</div>
        <form id="mcTelefonoForm" class="mc-edit-row">
          <div class="form-group">
            <label for="mcTelefonoInput">Nuevo número</label>
            <input type="tel" id="mcTelefonoInput" placeholder="Ej: 3011234567" maxlength="15" value="${escapeHTML(user.telefono_usuario || '')}">
          </div>
          <button type="submit" class="btn-primary"><i class="ti ti-device-floppy"></i> Guardar</button>
        </form>
      </div>
    </div>
  `;

  wireTelefonoForm(db, user);
}

function wireTelefonoForm(db, user) {
  const form = $('#mcTelefonoForm');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#mcTelefonoInput');
    const valor = input.value.trim();

    if (!/^[0-9+()\s-]{7,15}$/.test(valor)) {
      mcShowToast('Ingresa un teléfono válido (solo números, 7 a 15 dígitos).', 'error');
      return;
    }

    user.telefono_usuario = valor;
    CPC.saveDB(db);
    $('#mcTelefonoActual').textContent = valor;
    mcShowToast('Teléfono actualizado correctamente.', 'success');
  });
}

/* ════════════════════════════════════════════════════
   HISTORIAL (cotizaciones + reservas)
════════════════════════════════════════════════════ */
function renderHistorial(db, user) {
  const panel = $('#mcPanelHistorial');
  const cotizaciones = db.cotizaciones
    .filter(c => c.id_usuario_cotizacion === user.id_usuario)
    .sort((a, b) => new Date(b.fecha_creacion_cotizacion) - new Date(a.fecha_creacion_cotizacion));

  if (cotizaciones.length === 0) {
    panel.innerHTML = `
      <div class="mv-empty">
        <i class="ti ti-history-toggle"></i>
        <p>Todavía no tienes cotizaciones ni reservas. Explora nuestro catálogo y arma tu próximo viaje.</p>
        <a href="catalogo.html" class="btn-primary"><i class="ti ti-map-pin"></i> Explorar catálogo</a>
      </div>`;
    return;
  }

  panel.innerHTML = cotizaciones.map(cot => tarjetaCotizacion(db, cot)).join('');
  wireTarjetasHistorial(db, cotizaciones);
}

function tarjetaCotizacion(db, cot) {
  const destino = db.destinos.find(d => d.id_destino === cot.id_destino_principal_cotizacion);
  const venta = db.ventas.find(v => v.id_cotizacion_venta === cot.id_cotizacion);
  const detalles = db.detalles_ventas.filter(d => d.id_cotizacion_detalle === cot.id_cotizacion);

  let ventaHTML = '';
  if (venta) {
    const metodo = db.metodos_pagos.find(m => m.id_metodo_pago === venta.id_metodo_pago_venta);
    const estadoVenta = db.estados_ventas.find(e => e.id_estado_venta === venta.id_estado_venta);
    const reservas = db.reservas.filter(r => detalles.some(d => d.id_detalle_venta === r.id_detalle_venta_reserva));
    const fechas = reservas.length ? {
      inicio: reservas.reduce((min, r) => r.fecha_inicio_reserva < min ? r.fecha_inicio_reserva : min, reservas[0].fecha_inicio_reserva),
      fin: reservas.reduce((max, r) => r.fecha_fin_reserva > max ? r.fecha_fin_reserva : max, reservas[0].fecha_fin_reserva)
    } : null;

    ventaHTML = `
      <div class="mc-hist-venta">
        <span class="mc-hist-venta-item"><i class="ti ti-credit-card"></i> <b>${metodo ? escapeHTML(metodo.nombre_metodo) : '—'}</b></span>
        <span class="mc-hist-venta-item"><i class="ti ti-receipt"></i> Pago: <b>${estadoVenta ? escapeHTML(estadoVenta.descripcion_estado) : '—'}</b></span>
        ${fechas ? `<span class="mc-hist-venta-item"><i class="ti ti-calendar"></i> ${formatDate(fechas.inicio)} – ${formatDate(fechas.fin)}</span>` : ''}
      </div>`;
  }

  const detallesHTML = detalles.map(d => {
    const item = db.catalogo_items.find(i => i.id_item === d.id_item_detalle);
    const precio = d.cantidad_detalle * d.precio_unitario_detalle - (d.descuento_detalle || 0);
    return `
      <div class="mc-hist-detalle-item">
        <div class="mc-hist-detalle-nombre">${escapeHTML(item ? item.nombre_item : 'Servicio #' + d.id_item_detalle)}</div>
        <div class="mc-hist-detalle-meta">Cantidad: ${d.cantidad_detalle}</div>
        <div class="mc-hist-detalle-precio">${formatCOP(precio)}</div>
      </div>`;
  }).join('');

  return `
    <div class="mc-hist-card">
      <div class="mc-hist-top">
        <div>
          <div class="mc-hist-dest">${destino ? escapeHTML(destino.nombre_destino) : 'Destino por definir'}</div>
          <div class="mc-hist-meta">Cotización #${cot.id_cotizacion} · ${formatDate(cot.fecha_creacion_cotizacion)}</div>
        </div>
        <div class="mc-hist-badges">
          <span class="badge badge--${cot.estado_cotizacion}">${cot.estado_cotizacion}</span>
        </div>
      </div>
      <div class="mc-hist-total">${formatCOP(cot.total_cotizacion)}</div>

      ${ventaHTML}

      <button type="button" class="mc-hist-more-btn" data-cotizacion="${cot.id_cotizacion}">
        <i class="ti ti-chevron-right"></i> Ver servicios (${detalles.length})
      </button>
      <div class="mc-hist-detalles" id="mcDetalles-${cot.id_cotizacion}" hidden>
        ${detallesHTML}
      </div>
    </div>`;
}

function wireTarjetasHistorial() {
  $$('.mc-hist-more-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.cotizacion;
      const bloque = $('#mcDetalles-' + id);
      const abrir = bloque.hidden;
      bloque.hidden = !abrir;
      btn.classList.toggle('open', abrir);
      btn.innerHTML = `<i class="ti ti-chevron-right"></i> ${abrir ? 'Ocultar' : 'Ver'} servicios (${bloque.children.length})`;
    });
  });
}

/* ── Toast simple (mismo patrón que mi-viaje.js / admin.js) ──────── */
let mcToastTimer;
function mcShowToast(msg, type = 'info') {
  const toast = $('#adminToast');
  if (!toast) return;
  toast.className = 'admin-toast show' + (type === 'error' ? ' error' : type === 'success' ? ' success' : '');
  toast.innerHTML = `<i class="ti ${type === 'error' ? 'ti-alert-circle' : type === 'success' ? 'ti-circle-check' : 'ti-info-circle'}"></i> ${escapeHTML(msg)}`;
  clearTimeout(mcToastTimer);
  mcToastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
}
