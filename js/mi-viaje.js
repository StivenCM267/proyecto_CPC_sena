/**
 * CPC TURISMO — mi-viaje.js
 * Portal del estudiante: muestra el plan de viaje (cotización confirmada,
 * servicios incluidos, estado de pago) y las boletas del usuario logueado.
 * Sólo lectura — es una simulación, no permite editar ni registrar datos.
 */
'use strict';

const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

// formatCOP, formatDate y escapeHTML ahora viven en js/main.js (cárgalo antes de este archivo)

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
  if (role === 'cliente') { window.location.href = 'mi-cuenta.html'; return; }

  // role === 'estudiante' → mostrar el portal
  $('#mvGate').classList.add('admin-hidden');
  $('#mvShell').classList.remove('admin-hidden');

  $('#mvWelcome').textContent = `Hola, ${user.nombres_usuario.split(' ')[0]} 👋`;
  $('#mvAvatar').textContent = user.nombres_usuario.trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();

  initTabs();
  renderContent(db, user);
});

/* ════════════════════════════════════════════════════
   NAVEGACIÓN LATERAL (Resumen / Servicios / Boletas)
════════════════════════════════════════════════════ */
function initTabs() {
  const tabs = {
    resumen:   { btn: $('#mvTabResumenBtn'),   panel: $('#mvPanelResumen') },
    servicios: { btn: $('#mvTabServiciosBtn'), panel: $('#mvPanelServicios') },
    boletas:   { btn: $('#mvTabBoletasBtn'),   panel: $('#mvPanelBoletas') }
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
  const inicial = location.hash.replace('#', '');
  if (tabs[inicial]) activar(inicial);
}

/* Foto del destino para la tarjeta del viaje (mismos archivos que usa el sitio público) */
const IMG_PORTAL = [
  [/cartagena/i, 'imagenes/cartagena.jfif'],
  [/guajira/i, 'imagenes/guajira.jpg'],
  [/amazonas/i, 'imagenes/amazonas.webp'],
  [/eje cafetero|cafeter/i, 'imagenes/cafetero.webp'],
  [/pac[ií]fico/i, 'imagenes/pacifico.jfif'],
  [/sierra nevada|nevada/i, 'imagenes/nevada.webp'],
  [/san andr[eé]s/i, 'imagenes/sandres.webp']
];
function imagenDestino(nombre) {
  const m = nombre && IMG_PORTAL.find(([re]) => re.test(nombre));
  return m ? m[1] : 'imagenes/fondo-borroso.webp';
}

/* ════════════════════════════════════════════════════
   RENDER (siempre muestra el diseño completo, haya o no datos)
════════════════════════════════════════════════════ */
function renderContent(db, user) {
  const colegio = db.colegios.find(c => c.id_colegio === user.id_colegio_usuario);
  const curso = db.curso.find(c => c.id_curso === user.id_curso_pertenece_usuario);

  const cotizacion = db.cotizaciones.find(c => c.id_usuario_cotizacion === user.id_usuario) || null;
  const boletas = db.boletas.filter(b => b.id_usuario_boleta === user.id_usuario);

  const destino = cotizacion ? db.destinos.find(d => d.id_destino === cotizacion.id_destino_principal_cotizacion) : null;
  const venta = cotizacion ? db.ventas.find(v => v.id_cotizacion_venta === cotizacion.id_cotizacion) : null;
  const estadoVenta = venta ? db.estados_ventas.find(e => e.id_estado_venta === venta.id_estado_venta) : null;
  const detalles = cotizacion ? db.detalles_ventas.filter(d => d.id_cotizacion_detalle === cotizacion.id_cotizacion) : [];

  const abonos = venta ? db.abonos.filter(a => a.id_venta_abono === venta.id_venta) : [];
  const totalAbonado = abonos.reduce((sum, a) => sum + Number(a.valor_abono || 0), 0);
  const total = cotizacion ? Number(cotizacion.total_cotizacion || 0) : 0;
  const saldo = Math.max(total - totalAbonado, 0);
  const pct = total > 0 ? Math.min(Math.round((totalAbonado / total) * 100), 100) : 0;

  const detalleIds = detalles.map(d => d.id_detalle_venta);
  const reservas = db.reservas.filter(r => detalleIds.includes(r.id_detalle_venta_reserva));
  const fechaInicio = reservas.length ? reservas.reduce((min, r) => r.fecha_inicio_reserva < min ? r.fecha_inicio_reserva : min, reservas[0].fecha_inicio_reserva) : null;
  const fechaFin = reservas.length ? reservas.reduce((max, r) => r.fecha_fin_reserva > max ? r.fecha_fin_reserva : max, reservas[0].fecha_fin_reserva) : null;
  const rangoFechas = fechaInicio ? `${formatDate(fechaInicio)} – ${formatDate(fechaFin)}` : 'Fechas por definir';
  const nombreDestino = destino ? destino.nombre_destino : 'Destino por confirmar';
  const colegioTxt = colegio ? `${colegio.nombre_colegio}${curso ? ' · ' + curso.nombre_curso : ''}` : 'Colegio sin asignar';

  /* ── Portada y columna lateral ─────────────────── */
  $('#mvSchoolBadge').innerHTML = `
    <div class="pt-stat"><div class="pt-stat-num">${curso ? escapeHTML(curso.nombre_curso) : '—'}</div><div class="pt-stat-label">Curso</div></div>
    <div class="pt-stat"><div class="pt-stat-num">${pct}%</div><div class="pt-stat-label">Pagado</div></div>`;
  $('#mvServiciosCount').textContent = detalles.length;
  $('#mvBoletasCount').textContent = boletas.length;

  const doc = `${user.tipo_documento_usuario || ''} ${user.numero_documento_usuario || ''}`.trim() || '—';
  $('#mvProfileCard').innerHTML = `
    <div class="pt-rail-title">Mi perfil</div>
    <dl class="pt-dl">
      <div><dt><i class="ti ti-school" aria-hidden="true"></i> Colegio</dt><dd>${escapeHTML(colegioTxt)}</dd></div>
      <div><dt><i class="ti ti-mail" aria-hidden="true"></i> Correo</dt><dd>${escapeHTML(user.correo_usuario)}</dd></div>
      <div><dt><i class="ti ti-phone" aria-hidden="true"></i> Teléfono</dt><dd>${escapeHTML(user.telefono_usuario || '—')}</dd></div>
      <div><dt><i class="ti ti-id" aria-hidden="true"></i> Documento</dt><dd>${escapeHTML(doc)}</dd></div>
    </dl>`;

  /* ── Línea de tiempo: se calcula con los datos reales ── */
  const hoy = new Date().toISOString().slice(0, 10);
  const hecho = [
    !!cotizacion,
    total > 0 && pct >= 100,
    boletas.length > 0,
    !!fechaFin && String(fechaFin).slice(0, 10) < hoy
  ];
  const actual = hecho.indexOf(false);       // la primera etapa pendiente es la "actual"
  const etapas = [
    { icono: 'ti-clipboard-check', titulo: 'Inscripción', sub: cotizacion ? `Cotización #${cotizacion.id_cotizacion}` : 'Pendiente' },
    { icono: 'ti-credit-card',     titulo: 'Pagos',       sub: total > 0 ? `${pct}% pagado` : 'Sin abonos aún' },
    { icono: 'ti-ticket',          titulo: 'Boleta',      sub: boletas.length ? `${boletas.length} registrada${boletas.length > 1 ? 's' : ''}` : 'Sin registrar' },
    { icono: 'ti-plane-departure', titulo: 'Viaje',       sub: fechaInicio ? formatDate(fechaInicio) : 'Por definir' }
  ];
  const pasosHTML = etapas.map((e, i) => {
    const cls = hecho[i] ? 'done' : (i === actual ? 'current' : '');
    return `
      <li class="pt-step ${cls}"${i === actual ? ' aria-current="step"' : ''}>
        <span class="pt-step-dot"><i class="ti ${hecho[i] ? 'ti-check' : e.icono}" aria-hidden="true"></i></span>
        <span class="pt-step-title">${e.titulo}</span>
        <span class="pt-step-sub">${escapeHTML(e.sub)}</span>
      </li>`;
  }).join('');

  /* ── Panel 1: Resumen del viaje ────────────────── */
  $('#mvPanelResumen').innerHTML = `
    <div class="pt-trip" style="background-image:url('${imagenDestino(nombreDestino)}')">
      <span class="pt-trip-eyebrow">Tu viaje de grado</span>
      <h2>${escapeHTML(nombreDestino)}</h2>
      <div class="pt-trip-meta">
        <span><i class="ti ti-calendar-event" aria-hidden="true"></i> ${rangoFechas}</span>
        <span><i class="ti ti-receipt" aria-hidden="true"></i> ${estadoVenta ? escapeHTML(estadoVenta.descripcion_estado) : (cotizacion ? escapeHTML(cotizacion.estado_cotizacion) : 'Sin cotización')}</span>
        <span><i class="ti ti-school" aria-hidden="true"></i> ${escapeHTML(colegioTxt)}</span>
      </div>
    </div>

    ${cotizacion ? '' : `
    <div class="pt-card">
      <div class="mv-empty" style="border:0;">
        <i class="ti ti-map-off" aria-hidden="true"></i>
        <p>Aún no tienes un plan de viaje cotizado. Cuando tu colegio confirme el viaje de grado, aquí verás todos los detalles.</p>
        <a href="catalogo.html" class="btn-primary"><i class="ti ti-map-pin" aria-hidden="true"></i> Ver planes disponibles</a>
      </div>
    </div>`}

    <div class="pt-card">
      <div class="pt-panel-head"><h2>Etapas de tu viaje</h2><p>Así vas avanzando desde la inscripción hasta el día del viaje.</p></div>
      <ol class="pt-steps">${pasosHTML}</ol>
    </div>

    <div class="pt-card">
      <div class="pt-panel-head"><h2>Estado de pagos</h2><p>Resumen de tus abonos frente al valor total del plan.</p></div>
      <div class="pt-pay">
        <div class="pt-pay-grid">
          <div class="pt-pay-tile"><div class="pt-pay-label">Abonado</div><div class="pt-pay-value">${formatCOP(totalAbonado)}</div></div>
          <div class="pt-pay-tile"><div class="pt-pay-label">Total del plan</div><div class="pt-pay-value">${formatCOP(total)}</div></div>
          <div class="pt-pay-tile"><div class="pt-pay-label">Saldo pendiente</div><div class="pt-pay-value ${saldo > 0 ? 'is-debt' : (total > 0 ? 'is-ok' : '')}">${formatCOP(saldo)}</div></div>
        </div>
        <div class="mv-progress-labels"><span>Avance de pago</span><span><strong>${pct}%</strong></span></div>
        <div class="mv-progress-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div class="mv-progress-fill" style="width:${pct}%;"></div></div>
      </div>
    </div>`;

  /* ── Panel 2: Servicios incluidos ──────────────── */
  $('#mvPanelServicios').innerHTML = `
    <div class="pt-card">
      <div class="pt-panel-head"><h2>Servicios incluidos</h2><p>Todo lo que contempla tu plan de viaje.</p></div>
      ${detalles.length ? `<div class="mv-items-grid">` + detalles.map(d => {
        const item = db.catalogo_items.find(i => i.id_item === d.id_item_detalle);
        return `
          <div class="mv-item-card">
            <div class="mv-item-card-top">
              <div class="mv-item-name">${escapeHTML(item ? item.nombre_item : 'Servicio #' + d.id_item_detalle)}</div>
              ${item ? `<span class="badge badge--tipo-${item.tipo_item}">${item.tipo_item}</span>` : ''}
            </div>
            <div class="mv-item-meta">Cantidad: ${d.cantidad_detalle}${d.observaciones_detalle ? ' · ' + escapeHTML(d.observaciones_detalle) : ''}</div>
          </div>`;
      }).join('') + `</div>` : `
      <div class="mv-empty" style="border:0;"><i class="ti ti-list" aria-hidden="true"></i><p>Todavía no hay servicios agregados a tu plan.</p></div>`}
    </div>`;

  /* ── Panel 3: Boletas ──────────────────────────── */
  $('#mvPanelBoletas').innerHTML = `
    <div class="pt-card">
      <div class="pt-panel-head"><h2>Mis boletas</h2><p>Registra el número de tu boleta física o del correo de confirmación.</p></div>
      <div class="mv-add-boleta">
        <input type="text" id="mvBoletaInput" class="pt-input" placeholder="N.º de boleta, ej: CPC-2026-000456" maxlength="40" aria-label="Número de boleta">
        <button type="button" id="mvAddBoletaBtn" class="pt-btn pt-btn--primary"><i class="ti ti-plus" aria-hidden="true"></i> Agregar boleta</button>
      </div>
      <p class="mv-add-boleta-hint">Quedará guardada en tu portal.</p>
      ${boletas.length ? `<div class="pt-tickets">` + boletas.map(b => `
        <div class="mv-ticket">
          <div class="mv-ticket-main">
            <div class="mv-ticket-eyebrow">Boleta de viaje</div>
            <div class="mv-ticket-title">${escapeHTML(destino ? destino.nombre_destino : 'Viaje CPC Turismo')}</div>
            <div class="mv-ticket-sub">${escapeHTML(user.nombres_usuario)} · ${rangoFechas}</div>
          </div>
          <div class="mv-ticket-stub">
            <i class="ti ti-qrcode" aria-hidden="true"></i>
            <span>N.º de boleta</span>
            <div class="mv-ticket-num">${escapeHTML(b.num_boleta)}</div>
          </div>
        </div>`).join('') + `</div>` : `
      <div class="mv-empty" style="border:0;margin-top:.5rem;"><i class="ti ti-ticket-off" aria-hidden="true"></i><p>Aún no tienes boletas registradas. Agrega el número de la tuya arriba, o espera a que se generen cuando tu pago esté completo.</p></div>`}
    </div>`;

  wireAgregarBoleta(db, user);
}

/* ── Agregar boleta (conectado a la "BD" compartida en localStorage,
   la misma que gestiona el panel de admin vía js/cpc-seed.js) ───── */
function wireAgregarBoleta(db, user) {
  const btn   = $('#mvAddBoletaBtn');
  const input = $('#mvBoletaInput');
  if (!btn || !input) return;

  function agregar() {
    const valor = input.value.trim();
    if (!valor) {
      input.focus();
      return;
    }
    const yaExiste = db.boletas.some(b => b.num_boleta.toLowerCase() === valor.toLowerCase());
    if (yaExiste) {
      mvShowToast('Ya tienes una boleta registrada con ese número.', 'error');
      return;
    }

    const nextId = db.boletas.reduce((max, b) => Math.max(max, Number(b.id_boleta) || 0), 0) + 1;
    db.boletas.push({
      id_boleta: nextId,
      num_boleta: valor,
      id_usuario_boleta: user.id_usuario
    });
    CPC.saveDB(db);

    mvShowToast('Boleta agregada correctamente.', 'success');
    renderContent(db, user);
    const mantener = $('#mvTabBoletasBtn'); if (mantener) mantener.click();
  }

  btn.addEventListener('click', agregar);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); agregar(); }
  });
}

/* ── Toast simple (mismo patrón visual que el panel de admin,
   ver #adminToast en mi-viaje.html / css/admin.css) ─────────────── */
let toastTimer;
function mvShowToast(msg, type = 'info') {
  const toast = $('#adminToast');
  if (!toast) return;
  toast.className = 'admin-toast show' + (type === 'error' ? ' error' : type === 'success' ? ' success' : '');
  toast.innerHTML = `<i class="ti ${type === 'error' ? 'ti-alert-circle' : type === 'success' ? 'ti-circle-check' : 'ti-info-circle'}"></i> ${escapeHTML(msg)}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
}