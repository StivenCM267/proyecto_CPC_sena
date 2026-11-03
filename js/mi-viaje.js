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

  const colegio = db.colegios.find(c => c.id_colegio === user.id_colegio_usuario);
  const curso = db.curso.find(c => c.id_curso === user.id_curso_pertenece_usuario);
  $('#mvSchoolBadge').innerHTML = colegio
    ? `<i class="ti ti-school"></i> <span>${escapeHTML(colegio.nombre_colegio)}${curso ? ' · ' + escapeHTML(curso.nombre_curso) : ''}</span>`
    : '';

  renderContent(db, user);
});

function renderContent(db, user) {
  const content = $('#mvContent');

  const cotizacion = db.cotizaciones.find(c => c.id_usuario_cotizacion === user.id_usuario);
  const boletas = db.boletas.filter(b => b.id_usuario_boleta === user.id_usuario);

  if (!cotizacion) {
    content.innerHTML = `
      <div class="mv-empty">
        <i class="ti ti-map-off"></i>
        <p>Aún no tienes un plan de viaje cotizado. Cuando tu colegio confirme el viaje de grado, aquí podrás ver todos los detalles y tus boletas.</p>
        <a href="catalogo.html" class="btn-primary"><i class="ti ti-map-pin"></i> Ver planes disponibles</a>
      </div>`;
    return;
  }

  const destino = db.destinos.find(d => d.id_destino === cotizacion.id_destino_principal_cotizacion);
  const venta = db.ventas.find(v => v.id_cotizacion_venta === cotizacion.id_cotizacion);
  const estadoVenta = venta ? db.estados_ventas.find(e => e.id_estado_venta === venta.id_estado_venta) : null;
  const detalles = db.detalles_ventas.filter(d => d.id_cotizacion_detalle === cotizacion.id_cotizacion);

  const abonos = venta ? db.abonos.filter(a => a.id_venta_abono === venta.id_venta) : [];
  const totalAbonado = abonos.reduce((sum, a) => sum + Number(a.valor_abono || 0), 0);
  const total = Number(cotizacion.total_cotizacion || 0);
  const saldo = Math.max(total - totalAbonado, 0);
  const pct = total > 0 ? Math.min(Math.round((totalAbonado / total) * 100), 100) : 0;

  const detalleIds = detalles.map(d => d.id_detalle_venta);
  const reservas = db.reservas.filter(r => detalleIds.includes(r.id_detalle_venta_reserva));
  const fechaInicio = reservas.length ? reservas.reduce((min, r) => r.fecha_inicio_reserva < min ? r.fecha_inicio_reserva : min, reservas[0].fecha_inicio_reserva) : null;
  const fechaFin = reservas.length ? reservas.reduce((max, r) => r.fecha_fin_reserva > max ? r.fecha_fin_reserva : max, reservas[0].fecha_fin_reserva) : null;

  let html = '';

  /* ── Resumen del plan ───────────────────────── */
  html += `
    <section class="mv-section">
      <h2 class="mv-section-title"><i class="ti ti-map-pin"></i> Tu plan de viaje</h2>
      <div class="panel-card" style="padding:1.4rem 1.5rem;">
        <div class="stats-grid" style="margin-bottom:0;">
          <div class="stat-card">
            <div class="stat-icon stat-icon--blue"><i class="ti ti-map-pin"></i></div>
            <div><div class="stat-value" style="font-size:1.05rem;">${escapeHTML(destino ? destino.nombre_destino : '—')}</div><div class="stat-label">Destino</div></div>
          </div>
          <div class="stat-card">
            <div class="stat-icon stat-icon--yellow"><i class="ti ti-calendar-event"></i></div>
            <div><div class="stat-value" style="font-size:1.05rem;">${fechaInicio ? formatDate(fechaInicio) + ' – ' + formatDate(fechaFin) : 'Por definir'}</div><div class="stat-label">Fechas del viaje</div></div>
          </div>
          <div class="stat-card">
            <div class="stat-icon stat-icon--green"><i class="ti ti-receipt"></i></div>
            <div><div class="stat-value" style="font-size:1.05rem;">${estadoVenta ? escapeHTML(estadoVenta.descripcion_estado) : escapeHTML(cotizacion.estado_cotizacion)}</div><div class="stat-label">Estado de la venta</div></div>
          </div>
        </div>

        <div class="mv-progress-wrap">
          <div class="mv-progress-labels">
            <span>Abonado: <strong style="color:var(--blue-dark);">${formatCOP(totalAbonado)}</strong></span>
            <span>Total: <strong style="color:var(--blue-dark);">${formatCOP(total)}</strong></span>
          </div>
          <div class="mv-progress-bar"><div class="mv-progress-fill" style="width:${pct}%;"></div></div>
          <div class="mv-progress-labels" style="margin-top:6px;">
            <span>${pct}% pagado</span>
            <span>Saldo pendiente: <strong style="color:${saldo > 0 ? 'var(--red)' : 'var(--green,#2e7d32)'};">${formatCOP(saldo)}</strong></span>
          </div>
        </div>
      </div>
    </section>`;

  /* ── Servicios incluidos ────────────────────── */
  html += `
    <section class="mv-section">
      <h2 class="mv-section-title"><i class="ti ti-list-details"></i> Servicios incluidos</h2>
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
      }).join('') + `</div>` : `<div class="mv-empty"><i class="ti ti-list"></i><p>Todavía no hay servicios agregados a tu plan.</p></div>`}
    </section>`;

  /* ── Boletas ─────────────────────────────────── */
  html += `
    <section class="mv-section">
      <h2 class="mv-section-title"><i class="ti ti-ticket"></i> Mis boletas</h2>

      <div class="mv-add-boleta">
        <input type="text" id="mvBoletaInput" placeholder="N.º de boleta, ej: CPC-2026-000456" maxlength="40">
        <button type="button" id="mvAddBoletaBtn" class="btn-primary"><i class="ti ti-plus"></i> Agregar boleta</button>
      </div>
      <p class="mv-add-boleta-hint">Ingresa aquí el número de tu boleta física o del correo de confirmación. Quedará guardada en tu portal.</p>

      ${boletas.length ? boletas.map(b => `
        <div class="mv-ticket" style="margin-bottom:.9rem;">
          <div class="mv-ticket-main">
            <div class="mv-ticket-eyebrow">Boleta de viaje</div>
            <div class="mv-ticket-title">${escapeHTML(destino ? destino.nombre_destino : 'Viaje CPC Turismo')}</div>
            <div class="mv-ticket-sub">${escapeHTML(user.nombres_usuario)} · ${fechaInicio ? formatDate(fechaInicio) + ' – ' + formatDate(fechaFin) : 'Fecha por definir'}</div>
          </div>
          <div class="mv-ticket-stub">
            <i class="ti ti-qrcode"></i>
            <span>N.º de boleta</span>
            <div class="mv-ticket-num">${escapeHTML(b.num_boleta)}</div>
          </div>
        </div>
      `).join('') : `
        <div class="mv-empty">
          <i class="ti ti-ticket-off"></i>
          <p>Aún no tienes boletas registradas. Agrega el número de la tuya arriba, o espera a que se generen cuando tu pago esté completo.</p>
        </div>`}
    </section>`;

  content.innerHTML = html;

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