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
  $('#mcAvatar').textContent = iniciales(user.nombres_usuario);

  initTabs();
  renderTodo(db, user);
});

const iniciales = (nombre) => nombre.trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();

/* ════════════════════════════════════════════════════
   NAVEGACIÓN LATERAL (Información / Seguridad / Historial)
════════════════════════════════════════════════════ */
function initTabs() {
  const tabs = {
    perfil:    { btn: $('#mcTabPerfilBtn'),    panel: $('#mcPanelPerfil') },
    seguridad: { btn: $('#mcTabSeguridadBtn'), panel: $('#mcPanelSeguridad') },
    historial: { btn: $('#mcTabHistorialBtn'), panel: $('#mcPanelHistorial') }
  };

  function activar(nombre) {
    Object.entries(tabs).forEach(([k, t]) => {
      const on = k === nombre;
      t.btn.classList.toggle('active', on);
      t.btn.setAttribute('aria-selected', String(on));
      t.panel.hidden = !on;
    });
    if (history.replaceState) history.replaceState(null, '', '#' + nombre);
  }

  Object.entries(tabs).forEach(([k, t]) => t.btn.addEventListener('click', () => activar(k)));

  // Permite abrir directamente una sección: mi-cuenta.html#seguridad
  const inicial = location.hash.replace('#', '');
  if (tabs[inicial]) activar(inicial);
}

/* ════════════════════════════════════════════════════
   RENDER GENERAL
════════════════════════════════════════════════════ */
function renderTodo(db, user) {
  renderStats(db, user);
  renderPerfil(db, user);
  renderSeguridad(db, user);
  renderHistorial(db, user);
}

function renderStats(db, user) {
  const cotizaciones = db.cotizaciones.filter(c => c.id_usuario_cotizacion === user.id_usuario);
  const ventas = db.ventas.filter(v => v.id_usuario_venta === user.id_usuario);
  $('#mcStatsBadge').innerHTML = `
    <div class="pt-stat"><div class="pt-stat-num">${cotizaciones.length}</div><div class="pt-stat-label">Cotizaciones</div></div>
    <div class="pt-stat"><div class="pt-stat-num">${ventas.length}</div><div class="pt-stat-label">Reservas</div></div>
  `;
  $('#mcHistCount').textContent = cotizaciones.length;
}

/* ════════════════════════════════════════════════════
   INFORMACIÓN PERSONAL (correo y teléfono editables)
════════════════════════════════════════════════════ */
const TIPO_DOC_LABEL = { CC: 'Cédula de ciudadanía', TI: 'Tarjeta de identidad', CE: 'Cédula de extranjería' };

function renderPerfil(db, user) {
  const desde = user.fecha_registro_usuario ? formatDate(user.fecha_registro_usuario) : '—';
  const estado = db.estados_usuario.find(e => e.id_estado_usuario === user.id_estado_usuario);
  const doc = `${TIPO_DOC_LABEL[user.tipo_documento_usuario] || user.tipo_documento_usuario || ''} ${user.numero_documento_usuario || ''}`.trim() || '—';

  const filaEditable = (campo, icono, etiqueta, valor, tipoInput, placeholder, ayuda) => `
    <div class="pt-row" data-campo="${campo}">
      <div class="pt-row-icon"><i class="ti ${icono}" aria-hidden="true"></i></div>
      <div>
        <div class="pt-row-label">${etiqueta}</div>
        <div class="pt-row-value" data-valor>${escapeHTML(valor || '—')}</div>
      </div>
      <button type="button" class="pt-btn pt-btn--ghost" data-editar aria-expanded="false">
        <i class="ti ti-pencil" aria-hidden="true"></i> Editar
      </button>
      <form class="pt-edit" data-form hidden novalidate>
        <div class="pt-edit-row">
          <input class="pt-input" type="${tipoInput}" name="${campo}" value="${escapeHTML(valor || '')}"
                 placeholder="${placeholder}" aria-label="${etiqueta}" autocomplete="${campo === 'correo' ? 'email' : 'tel'}">
          <button type="submit" class="pt-btn pt-btn--primary"><i class="ti ti-device-floppy" aria-hidden="true"></i> Guardar</button>
          <button type="button" class="pt-btn pt-btn--text" data-cancelar>Cancelar</button>
        </div>
        <p class="pt-error" data-error hidden></p>
        <p class="pt-hint">${ayuda}</p>
      </form>
    </div>`;

  const filaBloqueada = (icono, etiqueta, valor) => `
    <div class="pt-row">
      <div class="pt-row-icon pt-row-icon--lock"><i class="ti ${icono}" aria-hidden="true"></i></div>
      <div>
        <div class="pt-row-label">${etiqueta}</div>
        <div class="pt-row-value">${escapeHTML(valor)}</div>
      </div>
      <span class="pt-lock"><i class="ti ti-lock" aria-hidden="true"></i> No editable</span>
    </div>`;

  $('#mcPanelPerfil').innerHTML = `
    <div class="pt-card">
      <div class="pt-panel-head">
        <h2>Información personal</h2>
        <p>Cliente desde ${desde}. Mantén tus datos de contacto al día para recibir tus cotizaciones y confirmaciones.</p>
      </div>
      ${filaBloqueada('ti-user', 'Nombre completo', user.nombres_usuario)}
      ${filaEditable('correo', 'ti-mail', 'Correo electrónico', user.correo_usuario, 'email', 'tucorreo@ejemplo.com',
        'Es el correo con el que inicias sesión. En producción enviaríamos un enlace para confirmar el cambio.')}
      ${filaEditable('telefono', 'ti-phone', 'Teléfono de contacto', user.telefono_usuario, 'tel', 'Ej: 3011234567',
        'Solo números, entre 7 y 15 dígitos. Puedes incluir el indicativo (+57).')}
      ${filaBloqueada('ti-id', 'Documento de identidad', doc)}
      ${filaBloqueada('ti-shield-check', 'Estado de la cuenta', estado ? estado.descripcion_estado : '—')}
    </div>`;

  wireEdicion(db, user);
}

/** Validadores de los campos editables. Devuelven un mensaje de error o '' si es válido. */
const VALIDADORES = {
  correo(valor, db, user) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor)) return 'Ingresa un correo válido, por ejemplo nombre@dominio.com.';
    if (valor.toLowerCase() === user.correo_usuario.toLowerCase()) return 'Ese ya es tu correo actual.';
    const enUso = db.usuarios.some(u => u.id_usuario !== user.id_usuario && u.correo_usuario.toLowerCase() === valor.toLowerCase());
    return enUso ? 'Ese correo ya está registrado en otra cuenta.' : '';
  },
  telefono(valor) {
    return /^[0-9+()\s-]{7,15}$/.test(valor) ? '' : 'Ingresa un teléfono válido (solo números, 7 a 15 dígitos).';
  }
};
const CAMPO_BD = { correo: 'correo_usuario', telefono: 'telefono_usuario' };
const MENSAJE_OK = { correo: 'Correo actualizado correctamente.', telefono: 'Teléfono actualizado correctamente.' };

function wireEdicion(db, user) {
  $$('#mcPanelPerfil .pt-row[data-campo]').forEach(fila => {
    const campo   = fila.dataset.campo;
    const btn     = $('[data-editar]', fila);
    const form    = $('[data-form]', fila);
    const input   = $('input', form);
    const errorEl = $('[data-error]', form);
    const valorEl = $('[data-valor]', fila);

    const abrir = (abrir) => {
      form.hidden = !abrir;
      btn.hidden = abrir;
      btn.setAttribute('aria-expanded', String(abrir));
      errorEl.hidden = true;
      input.classList.remove('is-invalid');
      if (abrir) { input.value = user[CAMPO_BD[campo]] || ''; input.focus(); input.select(); }
    };

    btn.addEventListener('click', () => abrir(true));
    $('[data-cancelar]', form).addEventListener('click', () => abrir(false));
    form.addEventListener('keydown', (e) => { if (e.key === 'Escape') abrir(false); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const valor = input.value.trim();
      const error = VALIDADORES[campo](valor, db, user);
      if (error) {
        errorEl.textContent = error; errorEl.hidden = false;
        input.classList.add('is-invalid'); input.focus();
        return;
      }
      user[CAMPO_BD[campo]] = valor;
      CPC.saveDB(db);
      valorEl.textContent = valor;
      abrir(false);
      mcShowToast(MENSAJE_OK[campo], 'success');
    });
  });
}

/* ════════════════════════════════════════════════════
   SEGURIDAD (cambio de contraseña)
════════════════════════════════════════════════════ */
const REQUISITOS_CLAVE = [
  { id: 'len',   texto: 'Mínimo 8 caracteres', ok: v => v.length >= 8 },
  { id: 'upper', texto: 'Una mayúscula',       ok: v => /[A-ZÁÉÍÓÚÑ]/.test(v) },
  { id: 'lower', texto: 'Una minúscula',       ok: v => /[a-záéíóúñ]/.test(v) },
  { id: 'num',   texto: 'Un número',           ok: v => /\d/.test(v) }
];
const NIVELES_CLAVE = ['Escribe una contraseña nueva', 'Débil', 'Regular', 'Buena', 'Segura'];

function campoClave(id, etiqueta, auto) {
  return `
    <div class="pt-field">
      <label for="${id}">${etiqueta}</label>
      <div class="pt-pass">
        <input class="pt-input" type="password" id="${id}" autocomplete="${auto}" maxlength="64">
        <button type="button" class="pt-pass-toggle" data-ver="${id}" aria-label="Mostrar u ocultar contraseña">
          <i class="ti ti-eye" aria-hidden="true"></i>
        </button>
      </div>
      <p class="pt-error" id="${id}Err" hidden></p>
    </div>`;
}

function renderSeguridad(db, user) {
  $('#mcPanelSeguridad').innerHTML = `
    <div class="pt-card">
      <div class="pt-panel-head">
        <h2>Contraseña</h2>
        <p>Usa una contraseña única que no uses en otros sitios.</p>
      </div>
      <form class="pt-form" id="mcClaveForm" novalidate>
        ${campoClave('mcClaveActual', 'Contraseña actual', 'current-password')}
        ${campoClave('mcClaveNueva', 'Contraseña nueva', 'new-password')}
        <div>
          <div class="pt-meter" id="mcMeter" data-level="0" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          <p class="pt-meter-label" id="mcMeterLabel" aria-live="polite">${NIVELES_CLAVE[0]}</p>
        </div>
        <ul class="pt-reqs" id="mcReqs">
          ${REQUISITOS_CLAVE.map(r => `<li data-req="${r.id}"><i class="ti ti-circle-check" aria-hidden="true"></i> ${r.texto}</li>`).join('')}
        </ul>
        ${campoClave('mcClaveConf', 'Confirmar contraseña nueva', 'new-password')}
        <p class="pt-hint">Simulación: la contraseña actual no se contrasta con un servidor; en producción se verificaría antes de aplicar el cambio.</p>
        <div class="pt-form-actions">
          <button type="submit" class="pt-btn pt-btn--primary"><i class="ti ti-lock-check" aria-hidden="true"></i> Actualizar contraseña</button>
        </div>
      </form>
    </div>

    <div class="pt-card">
      <div class="pt-panel-head">
        <h2>Protección adicional</h2>
        <p>Herramientas para mantener tu cuenta más segura.</p>
      </div>
      <div class="pt-row">
        <div class="pt-row-icon pt-row-icon--lock"><i class="ti ti-device-mobile-check" aria-hidden="true"></i></div>
        <div>
          <div class="pt-row-label">Verificación en dos pasos</div>
          <div class="pt-row-value">Pide un código extra al iniciar sesión</div>
        </div>
        <span class="pt-lock pt-lock--soon"><i class="ti ti-clock" aria-hidden="true"></i> Próximamente</span>
      </div>
    </div>`;

  wireClave(db, user);
}

function wireClave(db, user) {
  const form = $('#mcClaveForm');
  const actual = $('#mcClaveActual'), nueva = $('#mcClaveNueva'), conf = $('#mcClaveConf');
  const meter = $('#mcMeter'), meterLabel = $('#mcMeterLabel');

  const setError = (input, msg) => {
    const el = $('#' + input.id + 'Err');
    el.textContent = msg; el.hidden = !msg;
    input.classList.toggle('is-invalid', !!msg);
  };

  // Mostrar / ocultar
  $$('[data-ver]', form).forEach(b => b.addEventListener('click', () => {
    const inp = $('#' + b.dataset.ver);
    const ver = inp.type === 'password';
    inp.type = ver ? 'text' : 'password';
    b.innerHTML = `<i class="ti ${ver ? 'ti-eye-off' : 'ti-eye'}" aria-hidden="true"></i>`;
  }));

  // Medidor y checklist en vivo
  function evaluar() {
    const v = nueva.value;
    let cumplidos = 0;
    REQUISITOS_CLAVE.forEach(r => {
      const ok = r.ok(v);
      if (ok) cumplidos++;
      $(`[data-req="${r.id}"]`, form).classList.toggle('ok', ok);
    });
    const nivel = v ? Math.max(cumplidos, 1) : 0;
    meter.dataset.level = nivel;
    meterLabel.textContent = NIVELES_CLAVE[nivel];
    return cumplidos === REQUISITOS_CLAVE.length;
  }
  nueva.addEventListener('input', evaluar);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    [actual, nueva, conf].forEach(i => setError(i, ''));
    let ok = true;

    // Misma regla mínima que el login de la simulación (cpc-seed.js: ≥ 4 caracteres)
    if (!actual.value || actual.value.length < 4) { setError(actual, 'Ingresa tu contraseña actual.'); ok = false; }
    if (!evaluar()) { setError(nueva, 'La contraseña nueva no cumple todos los requisitos.'); ok = false; }
    else if (nueva.value === actual.value) { setError(nueva, 'La nueva contraseña debe ser distinta a la actual.'); ok = false; }
    if (conf.value !== nueva.value) { setError(conf, 'Las contraseñas no coinciden.'); ok = false; }
    if (!ok) { (form.querySelector('.is-invalid') || actual).focus(); return; }

    user.contrasena_usuario = nueva.value;   // TODO backend: hashear (bcrypt) en el servidor
    CPC.saveDB(db);
    form.reset();
    evaluar();
    mcShowToast('Contraseña actualizada correctamente.', 'success');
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

  panel.innerHTML = `
    <div class="pt-card">
      <div class="pt-panel-head">
        <h2>Historial y reservas</h2>
        <p>${cotizaciones.length} ${cotizaciones.length === 1 ? 'cotización registrada' : 'cotizaciones registradas'} en tu cuenta.</p>
      </div>
    </div>
    ${cotizaciones.map(cot => tarjetaCotizacion(db, cot)).join('')}`;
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
