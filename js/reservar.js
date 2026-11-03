/**
 * CPC TURISMO — reservar.js
 * Página de reserva y pago (reemplaza al panel lateral "Mi cotización").
 *
 *  1. Tu selección  → líneas editables, fecha de salida
 *  2. Tus datos     → con sesión (cuenta) o como invitado (formulario)
 *  3. Pago          → total · abono 30% · reservar y pagar después
 *  4. Confirmación  → código de reserva, boleta y (invitado) crear contraseña
 *
 * SIMULACIÓN: no se realiza ningún cobro ni se piden datos de tarjeta.
 * La persistencia (cotización, venta, reservas, abono, boleta) la hace
 * CPCShop.confirmar(); ese es el punto a reemplazar por la API real.
 */
'use strict';

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

const ICONO_METODO = [[/cr[eé]dito|d[eé]bito|tarjeta/i, 'ti-credit-card'], [/pse/i, 'ti-building-bank'], [/nequi|daviplata/i, 'ti-device-mobile'], [/efectivo/i, 'ti-cash']];
const iconoMetodo = n => (ICONO_METODO.find(([re]) => re.test(n)) || [0, 'ti-wallet'])[1];
const UNIDAD_TXT = { unico: '', por_persona: 'personas', por_noche: 'noches', por_dia: 'días' };

let modalidad = 'total';
let metodo = '';
let fecha = '';

document.addEventListener('DOMContentLoaded', async () => {
  await CPCShop.init();
  CPCShop.refrescar();
  const meta = CPCShop.carrito().meta || {};
  fecha = (meta.fecha_salida && meta.fecha_salida > CPCShop.hoyISO()) ? meta.fecha_salida : '';
  const metodos = CPCShop.state.db.metodos_pagos || [];
  metodo = metodos.length ? metodos[0].nombre_metodo : '';

  if (!CPCShop.totalUnidades()) { renderVacio(); return; }
  renderEsqueleto();
  renderLineas();
  renderDatos();
  renderPago();
  renderResumen();
  document.addEventListener('cpc:cart', () => { /* otras pestañas */ });
});

/* ════════════════════════════════════════════════════
   ESTADOS
════════════════════════════════════════════════════ */
function renderVacio() {
  setPaso(1);
  $('#rsRoot').innerHTML = `
    <div class="vj-empty">
      <i class="ti ti-shopping-bag" aria-hidden="true"></i>
      <h2>Tu selección está vacía</h2>
      <p>Elige un plan ya armado o crea el tuyo con el hotel, el transporte y las actividades que prefieras.</p>
      <div class="vj-empty-actions">
        <a href="catalogo.html" class="btn-primary"><i class="ti ti-map-2" aria-hidden="true"></i> Ver planes</a>
        <a href="armar-plan.html" class="vj-btn-ghost"><i class="ti ti-adjustments-horizontal" aria-hidden="true"></i> Armar mi plan</a>
      </div>
    </div>`;
}

function setPaso(n) {
  $$('.rs-steps li').forEach((li, i) => {
    li.classList.toggle('done', i + 1 < n);
    li.classList.toggle('current', i + 1 === n);
    if (i + 1 === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
  });
}

function renderEsqueleto() {
  setPaso(1);
  const meta = CPCShop.carrito().meta || {};
  $('#rsRoot').innerHTML = `
    <div class="rs-grid">
      <div class="rs-main">
        <section class="rs-card" aria-labelledby="rsH1">
          <h2 id="rsH1"><span class="rs-num">1</span> Tu selección</h2>
          ${meta.nombre ? `<p class="rs-origin"><i class="ti ti-sparkles" aria-hidden="true"></i> ${escapeHTML(meta.nombre)}${meta.personas ? ' · ' + meta.personas + (meta.personas === 1 ? ' persona' : ' personas') : ''}</p>` : ''}
          <ul class="rs-lines" id="rsLines"></ul>
          <div class="rs-date">
            <label for="rsFecha"><i class="ti ti-calendar-event" aria-hidden="true"></i> Fecha de salida</label>
            <input type="date" id="rsFecha" class="vj-input" min="${CPCShop.sumarDias(CPCShop.hoyISO(), 1)}" value="${fecha}">
            <span class="rs-date-hint" id="rsFechaHint"></span>
          </div>
          <div class="rs-more">
            <a href="catalogo.html"><i class="ti ti-plus" aria-hidden="true"></i> Agregar más servicios</a>
            <button type="button" id="rsVaciar"><i class="ti ti-trash" aria-hidden="true"></i> Vaciar selección</button>
          </div>
        </section>

        <section class="rs-card" aria-labelledby="rsH2">
          <h2 id="rsH2"><span class="rs-num">2</span> Tus datos</h2>
          <div id="rsDatos"></div>
        </section>

        <section class="rs-card" aria-labelledby="rsH3">
          <h2 id="rsH3"><span class="rs-num">3</span> Pago</h2>
          <div id="rsPago"></div>
        </section>
      </div>
      <aside class="rs-summary" id="rsSummary" aria-label="Resumen de la reserva"></aside>
    </div>`;

  $('#rsFecha').addEventListener('change', e => {
    fecha = e.target.value; CPCShop.setMeta({ fecha_salida: fecha });
    $('#rsFecha').classList.remove('is-invalid'); renderFechaHint();
  });
  $('#rsVaciar').addEventListener('click', () => {
    if (!confirm('¿Vaciar tu selección? Esta acción no se puede deshacer.')) return;
    CPCShop.vaciar(); renderVacio();
  });
  renderFechaHint();
}

function renderFechaHint() {
  const dias = CPCShop.duracionCarrito();
  const el = $('#rsFechaHint');
  if (!el) return;
  el.textContent = fecha ? `Viaje del ${formatDate(fecha)} al ${formatDate(CPCShop.sumarDias(fecha, Math.max(dias - 1, 0)))} (${dias} ${dias === 1 ? 'día' : 'días'})` : `Duración estimada: ${dias} ${dias === 1 ? 'día' : 'días'}`;
}

/* ════════════════════════════════════════════════════
   1 · LÍNEAS
════════════════════════════════════════════════════ */
function renderLineas() {
  const c = CPCShop.carrito();
  $('#rsLines').innerHTML = c.detalles.map(d => {
    const it = CPCShop.getItem(d.id_item_detalle);
    if (!it) return '';
    const unidad = UNIDAD_TXT[it.unidad_venta_item] || '';
    return `
      <li class="rs-line" data-id="${it.id_item}">
        <img src="${CPCShop.imagen(it)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
        <div class="rs-line-info">
          <span class="rs-line-type"><i class="ti ${CPCShop.TIPO_ICON[it.tipo_item]}" aria-hidden="true"></i> ${CPCShop.TIPO_LABEL[it.tipo_item]}${it.id_destino_item ? ' · ' + escapeHTML(CPCShop.destinoCorto(it.id_destino_item)) : ''}</span>
          <strong>${escapeHTML(it.nombre_item)}</strong>
          <span class="rs-line-unit">${formatCOP(d.precio_unitario_detalle)}${CPCShop.UNIDAD_SUFIJO[it.unidad_venta_item] || ' c/u'}${d.observaciones_detalle ? ' · ' + escapeHTML(d.observaciones_detalle) : ''}</span>
        </div>
        <div class="vj-stepper vj-stepper--sm" role="group" aria-label="Cantidad de ${escapeHTML(it.nombre_item)}">
          <button type="button" data-d="-1" aria-label="Disminuir">−</button>
          <input type="number" min="1" max="999" value="${d.cantidad_detalle}" aria-label="${unidad || 'Cantidad'}">
          <button type="button" data-d="1" aria-label="Aumentar">+</button>
        </div>
        <b class="rs-line-total">${formatCOP(d.cantidad_detalle * d.precio_unitario_detalle)}</b>
        <button type="button" class="rs-line-x" data-quitar aria-label="Quitar ${escapeHTML(it.nombre_item)}"><i class="ti ti-x" aria-hidden="true"></i></button>
      </li>`;
  }).join('');

  $$('.rs-line').forEach(li => {
    const id = Number(li.dataset.id), input = $('input', li);
    const cambiar = (v) => {
      const res = CPCShop.cambiarCantidad(id, v);
      if (res.ok === false && res.msg) aviso(res.msg);
      if (!CPCShop.totalUnidades()) { renderVacio(); return; }
      renderLineas(); renderResumen(); renderPago();
    };
    $$('[data-d]', li).forEach(b => b.addEventListener('click', () => cambiar(Number(input.value) + Number(b.dataset.d))));
    input.addEventListener('change', () => cambiar(Number(input.value) || 1));
    $('[data-quitar]', li).addEventListener('click', () => cambiar(0));
  });
  renderFechaHint();
}

/* ════════════════════════════════════════════════════
   2 · DATOS (cuenta o invitado)
════════════════════════════════════════════════════ */
const iniciales = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();

function renderDatos() {
  const user = CPCShop.usuarioActual();
  const cont = $('#rsDatos');

  if (user) {
    cont.innerHTML = `
      <div class="rs-account">
        <span class="rs-avatar" aria-hidden="true">${escapeHTML(iniciales(user.nombres_usuario))}</span>
        <div>
          <strong>${escapeHTML(user.nombres_usuario)}</strong>
          <span>${escapeHTML(user.correo_usuario)}${user.telefono_usuario ? ' · ' + escapeHTML(user.telefono_usuario) : ''}</span>
        </div>
        <a href="login.html?next=reservar.html" class="rs-link">Usar otra cuenta</a>
      </div>
      <p class="rs-note"><i class="ti ti-circle-check" aria-hidden="true"></i> Reservarás con tu cuenta y la verás en <strong>Mi cuenta</strong>.</p>`;
    return;
  }

  cont.innerHTML = `
    <div class="rs-login-prompt">
      <div><strong>¿Ya tienes cuenta?</strong><span>Inicia sesión y no tendrás que escribir tus datos.</span></div>
      <a href="login.html?next=reservar.html" class="vj-btn-ghost"><i class="ti ti-login" aria-hidden="true"></i> Iniciar sesión</a>
    </div>
    <p class="rs-or"><span>o continúa como invitado</span></p>
    <form class="rs-form" id="rsGuest" novalidate>
      ${campo('gNombre', 'Nombre completo', 'text', 'name', 'Ej: Camila Andrea Restrepo')}
      ${campo('gCorreo', 'Correo electrónico', 'email', 'email', 'tucorreo@ejemplo.com')}
      ${campo('gTel', 'Teléfono', 'tel', 'tel', 'Ej: 3001234567')}
      <div class="rs-form-row">
        <div class="vj-field">
          <label for="gTipoDoc">Tipo de documento</label>
          <select id="gTipoDoc" class="vj-input"><option value="CC">Cédula de ciudadanía</option><option value="CE">Cédula de extranjería</option><option value="TI">Tarjeta de identidad</option></select>
        </div>
        ${campo('gNumDoc', 'Número de documento', 'text', 'off', 'Ej: 1020456783')}
      </div>
    </form>
    <p class="rs-note"><i class="ti ti-lock" aria-hidden="true"></i> Usamos estos datos solo para tu reserva. Al final podrás crear una contraseña para seguirla desde Mi cuenta.</p>`;
  $$('#rsGuest input').forEach(i => i.addEventListener('input', () => marcar(i, '')));
}

function campo(id, etiqueta, tipo, auto, placeholder) {
  return `<div class="vj-field"><label for="${id}">${etiqueta}</label>
    <input type="${tipo}" id="${id}" class="vj-input" autocomplete="${auto}" placeholder="${placeholder}">
    <span class="vj-error" id="${id}Err" hidden></span></div>`;
}
function marcar(input, msg) {
  const err = $('#' + input.id + 'Err');
  input.classList.toggle('is-invalid', !!msg);
  if (err) { err.textContent = msg; err.hidden = !msg; }
}

/** Valida el formulario de invitado. Devuelve los datos o null si hay errores. */
function leerInvitado() {
  const v = id => $('#' + id).value.trim();
  let ok = true;
  const req = (id, cond, msg) => { marcar($('#' + id), cond ? '' : msg); if (!cond) ok = false; };
  req('gNombre', v('gNombre').length >= 3, 'Escribe tu nombre completo.');
  req('gCorreo', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('gCorreo')), 'Ingresa un correo válido.');
  req('gTel', /^[0-9+()\s-]{7,15}$/.test(v('gTel')), 'Ingresa un teléfono válido (7 a 15 dígitos).');
  req('gNumDoc', /^[A-Za-z0-9-]{5,15}$/.test(v('gNumDoc')), 'Ingresa tu número de documento (5 a 15 caracteres).');
  if (!ok) { ($('#rsGuest .is-invalid') || {}).focus && $('#rsGuest .is-invalid').focus(); return null; }
  return { nombres: v('gNombre'), correo: v('gCorreo'), telefono: v('gTel'), tipo_doc: $('#gTipoDoc').value, numero_doc: v('gNumDoc') };
}

/* ════════════════════════════════════════════════════
   3 · PAGO
════════════════════════════════════════════════════ */
function renderPago() {
  const t = CPCShop.totales();
  const abono = Math.round(t.total * CPCShop.ABONO_PORCENTAJE);
  const metodos = CPCShop.state.db.metodos_pagos || [];
  const modos = [
    { id: 'total', titulo: 'Pagar el total ahora', monto: formatCOP(t.total), nota: 'Recibes tu boleta al instante.' },
    { id: 'abono', titulo: `Abonar el ${Math.round(CPCShop.ABONO_PORCENTAJE * 100)}% y reservar`, monto: `${formatCOP(abono)} hoy`, nota: `Retienes tu cupo; el saldo (${formatCOP(t.total - abono)}) lo pagas después.` },
    { id: 'despues', titulo: 'Reservar y pagar después', monto: '$0 hoy', nota: 'Guardamos tu cupo mientras coordinamos el pago contigo.' }
  ];
  $('#rsPago').innerHTML = `
    <div class="rs-modes" role="radiogroup" aria-label="Forma de pago">
      ${modos.map(m => `
        <label class="rs-mode ${modalidad === m.id ? 'is-on' : ''}">
          <input type="radio" name="modalidad" value="${m.id}" ${modalidad === m.id ? 'checked' : ''}>
          <span class="rs-mode-body"><strong>${m.titulo}</strong><em>${m.monto}</em><small>${m.nota}</small></span>
          <span class="ap-opt-check" aria-hidden="true"><i class="ti ti-check"></i></span>
        </label>`).join('')}
    </div>
    <div id="rsMetodosWrap" ${modalidad === 'despues' ? 'hidden' : ''}>
      <h3 class="rs-sub">Método de pago</h3>
      <div class="rs-methods" role="radiogroup" aria-label="Método de pago">
        ${metodos.map(m => `
          <label class="rs-method ${metodo === m.nombre_metodo ? 'is-on' : ''}">
            <input type="radio" name="metodo" value="${escapeHTML(m.nombre_metodo)}" ${metodo === m.nombre_metodo ? 'checked' : ''}>
            <i class="ti ${iconoMetodo(m.nombre_metodo)}" aria-hidden="true"></i><span>${escapeHTML(m.nombre_metodo)}</span>
          </label>`).join('')}
      </div>
    </div>
    <p class="rs-sim"><i class="ti ti-info-circle" aria-hidden="true"></i> <span><strong>Simulación:</strong> no se realiza ningún cobro ni se piden datos de tarjeta. Tu reserva queda registrada en el sistema.</span></p>`;

  $$('input[name="modalidad"]').forEach(r => r.addEventListener('change', () => { modalidad = r.value; renderPago(); renderResumen(); }));
  $$('input[name="metodo"]').forEach(r => r.addEventListener('change', () => { metodo = r.value; $$('.rs-method').forEach(l => l.classList.toggle('is-on', $('input', l).checked)); }));
}

/* ════════════════════════════════════════════════════
   RESUMEN LATERAL
════════════════════════════════════════════════════ */
function renderResumen() {
  const c = CPCShop.carrito(), t = CPCShop.totales();
  const hoy = modalidad === 'total' ? t.total : (modalidad === 'abono' ? Math.round(t.total * CPCShop.ABONO_PORCENTAJE) : 0);
  const etiqueta = { total: 'Pagar y reservar', abono: 'Abonar y reservar', despues: 'Reservar mi cupo' }[modalidad];
  $('#rsSummary').innerHTML = `
    <h2>Resumen</h2>
    <dl class="rs-sum">
      <div><dt>Subtotal</dt><dd>${formatCOP(t.subtotal)}</dd></div>
      ${t.descuento ? `<div class="is-disc"><dt>Descuento (${Math.round(t.porcentajeDescuento * 100)}%)</dt><dd>−${formatCOP(t.descuento)}</dd></div>` : ''}
      <div><dt>IVA (${CPCShop.IVA}%)</dt><dd>${formatCOP(t.impuesto)}</dd></div>
      <div class="is-total"><dt>Total</dt><dd>${formatCOP(t.total)}</dd></div>
    </dl>

    ${c.codigo_descuento
      ? `<div class="rs-coupon-on"><i class="ti ti-discount-check" aria-hidden="true"></i> <span>Código <strong>${escapeHTML(c.codigo_descuento)}</strong> aplicado</span> <button type="button" id="rsQuitarCodigo">Quitar</button></div>`
      : `<form class="rs-coupon" id="rsCodigoForm"><input type="text" id="rsCodigo" class="vj-input" placeholder="Código de descuento" aria-label="Código de descuento" autocomplete="off"><button type="submit" class="vj-btn-ghost">Aplicar</button></form>`}
    <p class="vj-error" id="rsCodigoErr" hidden></p>

    <div class="rs-today"><span>A pagar hoy</span><strong>${formatCOP(hoy)}</strong></div>
    <p class="vj-error rs-confirm-err" id="rsErr" role="alert" hidden></p>
    <button type="button" class="btn-primary rs-confirm" id="rsConfirmar"><i class="ti ti-lock-check" aria-hidden="true"></i> ${etiqueta}</button>
    <button type="button" class="rs-link rs-cotizar" id="rsCotizar">Guardar solo como cotización</button>
    <ul class="rs-trust">
      <li><i class="ti ti-shield-check" aria-hidden="true"></i> Reserva con o sin cuenta</li>
      <li><i class="ti ti-receipt" aria-hidden="true"></i> Precios en COP con IVA incluido</li>
      <li><a href="${CPCShop.WHATSAPP_URL}" target="_blank" rel="noopener"><i class="ti ti-brand-whatsapp" aria-hidden="true"></i> ¿Necesitas ayuda? Escríbenos</a></li>
    </ul>`;

  const form = $('#rsCodigoForm');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const res = CPCShop.aplicarCodigo($('#rsCodigo').value);
    if (!res.ok) { const er = $('#rsCodigoErr'); er.textContent = res.msg; er.hidden = false; return; }
    renderResumen(); renderPago();
  });
  const quitar = $('#rsQuitarCodigo');
  if (quitar) quitar.addEventListener('click', () => { CPCShop.quitarCodigo(); renderResumen(); renderPago(); });
  $('#rsConfirmar').addEventListener('click', () => confirmar(false));
  $('#rsCotizar').addEventListener('click', () => confirmar(true));
}

/* ════════════════════════════════════════════════════
   CONFIRMAR
════════════════════════════════════════════════════ */
function errorGeneral(msg) {
  const el = $('#rsErr'); el.textContent = msg; el.hidden = false;
  el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function aviso(msg) {
  let t = $('#vjToast');
  if (!t) { t = document.createElement('div'); t.id = 'vjToast'; t.className = 'vj-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.innerHTML = `<i class="ti ti-alert-circle" aria-hidden="true"></i> ${escapeHTML(msg)}`;
  t.classList.add('show'); clearTimeout(aviso.t); aviso.t = setTimeout(() => t.classList.remove('show'), 4000);
}

function confirmar(soloCotizar) {
  $('#rsErr').hidden = true;
  const user = CPCShop.usuarioActual();
  let invitado = null;

  if (!soloCotizar) {
    if (!fecha || fecha <= CPCShop.hoyISO()) {
      $('#rsFecha').classList.add('is-invalid'); $('#rsFecha').focus();
      return errorGeneral('Elige una fecha de salida para continuar.');
    }
  }
  if (!user) { invitado = leerInvitado(); if (!invitado) return errorGeneral('Revisa tus datos: hay campos por corregir.'); }
  if (!soloCotizar && modalidad !== 'despues' && !metodo) return errorGeneral('Elige un método de pago.');

  const btn = $('#rsConfirmar'); btn.disabled = true; btn.innerHTML = '<i class="ti ti-loader-2 vj-spin" aria-hidden="true"></i> Procesando…';
  // Pequeña pausa para que se sienta el "procesamiento" (la simulación es instantánea)
  setTimeout(() => {
    const res = CPCShop.confirmar({ modalidad: soloCotizar ? 'cotizar' : modalidad, invitado, metodo, fecha });
    if (!res.ok) {
      btn.disabled = false; renderResumen();
      if (res.code === 'correo_existente') {
        errorGeneral(res.msg); marcar($('#gCorreo'), 'Este correo ya tiene cuenta.');
      } else errorGeneral(res.msg || 'No se pudo completar la reserva.');
      return;
    }
    renderConfirmacion(res);
  }, 700);
}

/* ════════════════════════════════════════════════════
   4 · CONFIRMACIÓN
════════════════════════════════════════════════════ */
function renderConfirmacion(r) {
  setPaso(4);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  const esReserva = r.tipo === 'reserva';
  const estado = !esReserva ? 'Cotización guardada' : (r.modalidad === 'total' ? 'Pagada' : (r.modalidad === 'abono' ? 'Abono recibido' : 'Pendiente de pago'));
  const codigo = esReserva ? `Reserva #${r.id_venta}` : `Cotización #${r.id_cotizacion}`;
  const esInvitado = !!r.usuario.es_invitado;
  const rol = CPC.determineRole(r.usuario);

  $('#rsRoot').innerHTML = `
    <div class="rs-done">
      <div class="rs-done-icon"><i class="ti ti-circle-check" aria-hidden="true"></i></div>
      <h2>${esReserva ? '¡Reserva confirmada!' : '¡Cotización guardada!'}</h2>
      <p class="rs-done-sub">${esReserva
        ? (r.modalidad === 'despues' ? 'Guardamos tu cupo. Un asesor te contactará para coordinar el pago.' : 'Gracias por reservar con CPC Turismo. Te contactaremos con los detalles de tu viaje.')
        : 'Tu cotización quedó registrada. Un asesor de CPC Turismo te contactará pronto.'}</p>

      <div class="rs-ticket">
        <div class="rs-ticket-head"><span>${esReserva ? 'Tu reserva' : 'Tu cotización'}</span><strong>${codigo}</strong><em class="rs-badge rs-badge--${r.modalidad === 'total' ? 'ok' : (r.modalidad === 'abono' ? 'part' : 'wait')}">${estado}</em></div>
        <dl class="rs-ticket-grid">
          <div><dt>A nombre de</dt><dd>${escapeHTML(r.usuario.nombres_usuario)}</dd></div>
          <div><dt>Correo</dt><dd>${escapeHTML(r.usuario.correo_usuario)}</dd></div>
          ${esReserva ? `<div><dt>Fechas del viaje</dt><dd>${formatDate(r.fechaInicio)} – ${formatDate(r.fechaFin)}</dd></div>` : ''}
          ${esReserva && r.valorPago ? `<div><dt>Pagado hoy (${escapeHTML(r.metodo)})</dt><dd>${formatCOP(r.valorPago)}</dd></div>` : ''}
          ${esReserva ? `<div><dt>Saldo pendiente</dt><dd>${formatCOP(r.saldo)}</dd></div>` : ''}
          <div class="is-total"><dt>Total</dt><dd>${formatCOP(r.totales.total)}</dd></div>
          ${r.boleta ? `<div class="is-boleta"><dt>N.º de boleta</dt><dd>${escapeHTML(r.boleta)}</dd></div>` : ''}
        </dl>
      </div>

      ${esInvitado ? `
      <div class="rs-claim" id="rsClaim">
        <h3><i class="ti ti-user-plus" aria-hidden="true"></i> Crea tu contraseña y sigue tu reserva</h3>
        <p>Así podrás ver tu viaje, tus pagos y tus boletas en <strong>Mi cuenta</strong> cuando quieras.</p>
        <form id="rsClaimForm" novalidate>
          <div class="vj-field"><label for="cPass">Contraseña</label><input type="password" id="cPass" class="vj-input" autocomplete="new-password" placeholder="Mínimo 8 caracteres"></div>
          <div class="vj-field"><label for="cPass2">Confirmar contraseña</label><input type="password" id="cPass2" class="vj-input" autocomplete="new-password"></div>
          <p class="vj-error" id="cErr" hidden></p>
          <button type="submit" class="btn-primary"><i class="ti ti-lock-check" aria-hidden="true"></i> Crear mi cuenta</button>
        </form>
      </div>` : ''}

      <div class="rs-done-actions">
        ${esInvitado ? '' : `<a href="${CPC.redirectForRole(rol)}" class="btn-primary"><i class="ti ti-user-circle" aria-hidden="true"></i> ${rol === 'estudiante' ? 'Ver mi viaje' : 'Ver mi cuenta'}</a>`}
        <a href="catalogo.html" class="vj-btn-ghost"><i class="ti ti-map-2" aria-hidden="true"></i> Seguir explorando</a>
        <a href="${CPCShop.WHATSAPP_URL}" target="_blank" rel="noopener" class="vj-btn-ghost"><i class="ti ti-brand-whatsapp" aria-hidden="true"></i> Escribirnos con mi código</a>
      </div>
    </div>`;

  const claim = $('#rsClaimForm');
  if (claim) claim.addEventListener('submit', e => {
    e.preventDefault();
    const p1 = $('#cPass').value, p2 = $('#cPass2').value, er = $('#cErr');
    const mostrar = m => { er.textContent = m; er.hidden = false; };
    if (p1.length < 8 || !/[A-Za-z]/.test(p1) || !/\d/.test(p1)) return mostrar('Usa al menos 8 caracteres, con letras y números.');
    if (p1 !== p2) return mostrar('Las contraseñas no coinciden.');
    const res = CPCShop.activarCuenta(r.usuario.id_usuario, p1);
    if (!res.ok) return mostrar(res.msg);
    $('#rsClaim').innerHTML = `<h3><i class="ti ti-circle-check" aria-hidden="true"></i> ¡Tu cuenta está lista!</h3><p>Ya iniciaste sesión. Tu reserva te espera en Mi cuenta.</p><a href="mi-cuenta.html" class="btn-primary">Ir a mi cuenta</a>`;
  });
}
