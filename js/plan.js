/**
 * CPC TURISMO — plan.js
 * Página de detalle de un plan armado (plan.html?id=ID):
 * galería, itinerario, qué incluye, alojamiento, actividades, transporte
 * y tarjeta de reserva. Los datos salen de CPCShop (misma "BD" del admin).
 */
'use strict';

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

let plan = null;
let personas = 2;
let fecha = '';

document.addEventListener('DOMContentLoaded', async () => {
  await CPCShop.init();
  const root = $('#planRoot');
  const id = Number(new URLSearchParams(location.search).get('id'));
  plan = CPCShop.getItem(id);

  if (!plan || plan.tipo_item !== 'PLAN' || plan.estado_item === 'inactivo') {
    root.innerHTML = `
      <div class="vj-empty">
        <i class="ti ti-map-off" aria-hidden="true"></i>
        <h1>No encontramos este plan</h1>
        <p>Puede que ya no esté disponible o que el enlace sea incorrecto.</p>
        <a href="catalogo.html" class="btn-primary">Ver todos los planes</a>
      </div>`;
    return;
  }

  // Si el plan ya está en el carrito, parte de esa cantidad/fecha
  const enCarrito = CPCShop.cantidadEnCarrito(plan.id_item);
  const meta = CPCShop.carrito().meta || {};
  if (enCarrito) personas = enCarrito;
  if (meta.fecha_salida && meta.fecha_salida > CPCShop.hoyISO()) fecha = meta.fecha_salida;

  document.title = `${plan.nombre_item} · CPC Turismo`;
  render();
  wireGaleria();
  wireReserva();
  wireNavSecciones();
});

/* ════════════════════════════════════════════════════
   RENDER
════════════════════════════════════════════════════ */
function render() {
  const dias = CPCShop.duracion(plan), noches = CPCShop.noches(plan);
  const itin = CPCShop.itinerario(plan);
  const inc = CPCShop.incluye(plan), noInc = CPCShop.noIncluye(plan);
  const hotel = CPCShop.hotelDe(plan), transp = CPCShop.transporteDe(plan), acts = CPCShop.actividadesDe(plan);
  const cupos = CPCShop.cupos(plan);
  const nombre = escapeHTML(plan.nombre_item);

  const secciones = [
    ['resumen', 'Resumen'],
    itin.length && ['itinerario', 'Itinerario'],
    (inc.length || noInc.length) && ['incluye', 'Qué incluye'],
    hotel && ['alojamiento', 'Alojamiento'],
    acts.length && ['actividades', 'Actividades'],
    transp && ['transporte', 'Transporte'],
    ['reservar-info', 'Cómo reservar']
  ].filter(Boolean);

  $('#planRoot').innerHTML = `
    <nav class="vj-crumbs" aria-label="Ruta de navegación">
      <a href="index.html">Inicio</a><i class="ti ti-chevron-right" aria-hidden="true"></i>
      <a href="catalogo.html">Planes</a><i class="ti ti-chevron-right" aria-hidden="true"></i>
      <span>${nombre}</span>
    </nav>

    ${galeriaHTML()}

    <div class="vj-layout">
      <article class="vj-article">
        <header class="vj-head">
          <div class="vj-tags">
            <span class="vj-tag vj-tag--dest"><i class="ti ti-map-pin" aria-hidden="true"></i> ${escapeHTML(CPCShop.destinoNombre(plan.id_destino_item))}</span>
            <span class="vj-tag"><i class="ti ti-calendar-time" aria-hidden="true"></i> ${dias} días · ${noches} noches</span>
          </div>
          <h1>${nombre}</h1>
          <p class="vj-lead">${escapeHTML(plan.descripcion_item)}</p>
          <ul class="vj-facts">
            <li><i class="ti ti-plane" aria-hidden="true"></i><span>Transporte</span><strong>${escapeHTML(plan.ext.medio_transporte_plan || '—')}</strong></li>
            <li><i class="ti ti-tools-kitchen-2" aria-hidden="true"></i><span>Alimentación</span><strong>${escapeHTML(plan.ext.alimentacion_plan || '—')}</strong></li>
            ${hotel ? `<li><i class="ti ti-bed" aria-hidden="true"></i><span>Hotel</span><strong>${hotel.ext.categoria_estrellas_hotel}★ ${escapeHTML(hotel.nombre_item)}</strong></li>` : ''}
            <li><i class="ti ti-users" aria-hidden="true"></i><span>Cupos</span><strong>${cupos > 0 ? cupos + ' disponibles' : 'Agotado'}</strong></li>
          </ul>
        </header>

        <nav class="vj-subnav" aria-label="Secciones del plan">
          ${secciones.map(([id, label], i) => `<a href="#${id}" class="${i === 0 ? 'active' : ''}" data-sec="${id}">${label}</a>`).join('')}
        </nav>

        <section class="vj-sec" id="resumen">
          <h2>Resumen del plan</h2>
          <p>${escapeHTML(plan.descripcion_item)}${inc.length ? ' Entre lo incluido: ' + inc.slice(0, 3).map(escapeHTML).join('; ') + ' y más.' : ''}</p>
          ${inc.length ? `<ul class="vj-chips">${inc.slice(0, 4).map(t => `<li><i class="ti ti-check" aria-hidden="true"></i>${escapeHTML(t)}</li>`).join('')}</ul>` : ''}
        </section>

        ${itin.length ? `
        <section class="vj-sec" id="itinerario">
          <h2>Itinerario día a día</h2>
          <ol class="vj-timeline">
            ${itin.map(d => `
              <li>
                <span class="vj-day">Día ${d.dia}</span>
                <div><h3>${escapeHTML(d.titulo)}</h3>${d.descripcion ? `<p>${escapeHTML(d.descripcion)}</p>` : ''}</div>
              </li>`).join('')}
          </ol>
        </section>` : ''}

        ${(inc.length || noInc.length) ? `
        <section class="vj-sec" id="incluye">
          <h2>Qué incluye</h2>
          <div class="vj-incl">
            ${inc.length ? `<div><h3>Incluido</h3><ul class="vj-list vj-list--ok">${inc.map(t => `<li><i class="ti ti-circle-check" aria-hidden="true"></i>${escapeHTML(t)}</li>`).join('')}</ul></div>` : ''}
            ${noInc.length ? `<div><h3>No incluido</h3><ul class="vj-list vj-list--no">${noInc.map(t => `<li><i class="ti ti-circle-x" aria-hidden="true"></i>${escapeHTML(t)}</li>`).join('')}</ul></div>` : ''}
          </div>
        </section>` : ''}

        ${hotel ? `
        <section class="vj-sec" id="alojamiento">
          <h2>Alojamiento</h2>
          <div class="vj-mini">
            <img src="${CPCShop.imagen(hotel)}" alt="${escapeHTML(hotel.nombre_item)}" loading="lazy">
            <div>
              <span class="vj-stars" aria-label="${hotel.ext.categoria_estrellas_hotel} estrellas">${'★'.repeat(hotel.ext.categoria_estrellas_hotel)}</span>
              <h3>${escapeHTML(hotel.nombre_item)}</h3>
              <p>${escapeHTML(hotel.descripcion_item)}</p>
              <ul class="vj-meta">
                <li><i class="ti ti-map-pin" aria-hidden="true"></i> ${escapeHTML(hotel.ext.ubicacion_hotel || CPCShop.destinoNombre(hotel.id_destino_item))}</li>
                <li><i class="ti ti-bed" aria-hidden="true"></i> Habitación ${escapeHTML(hotel.ext.tipo_habitacion_hotel || '')}</li>
                <li><i class="ti ti-moon" aria-hidden="true"></i> ${noches} noches</li>
              </ul>
            </div>
          </div>
        </section>` : ''}

        ${acts.length ? `
        <section class="vj-sec" id="actividades">
          <h2>Actividades incluidas</h2>
          <div class="vj-cards">
            ${acts.map(a => `
              <div class="vj-card">
                <img src="${CPCShop.imagen(a)}" alt="${escapeHTML(a.nombre_item)}" loading="lazy">
                <div><h3>${escapeHTML(a.nombre_item)}</h3><p>${escapeHTML(a.descripcion_item)}</p>
                  <span class="vj-pill"><i class="ti ti-clock" aria-hidden="true"></i> ${escapeHTML(a.ext.duracion_actividad || '')}</span></div>
              </div>`).join('')}
          </div>
        </section>` : ''}

        ${transp ? `
        <section class="vj-sec" id="transporte">
          <h2>Transporte</h2>
          <div class="vj-mini vj-mini--icon">
            <div class="vj-mini-icon"><i class="ti ti-car" aria-hidden="true"></i></div>
            <div>
              <h3>${escapeHTML(transp.nombre_item)}</h3>
              <p>${escapeHTML(transp.descripcion_item)}</p>
              <ul class="vj-meta">
                <li><i class="ti ti-route" aria-hidden="true"></i> ${escapeHTML(transp.ext.origen_transporte || '')} → ${escapeHTML(transp.ext.destino_transporte || '')}</li>
                <li><i class="ti ti-users" aria-hidden="true"></i> Hasta ${transp.ext.capacidad_pasajeros_transporte} pasajeros</li>
              </ul>
            </div>
          </div>
        </section>` : ''}

        <section class="vj-sec" id="reservar-info">
          <h2>Cómo funciona tu reserva</h2>
          <ul class="vj-steps">
            <li><i class="ti ti-calendar-event" aria-hidden="true"></i><div><strong>Elige fecha y personas</strong><span>Usa la tarjeta de reserva y mira el total al instante.</span></div></li>
            <li><i class="ti ti-user-check" aria-hidden="true"></i><div><strong>Reserva con o sin cuenta</strong><span>Puedes iniciar sesión o continuar como invitado con tus datos.</span></div></li>
            <li><i class="ti ti-credit-card" aria-hidden="true"></i><div><strong>Paga como prefieras</strong><span>Pago total, abono del 30% o reserva y paga después.</span></div></li>
          </ul>
        </section>
      </article>

      <aside class="vj-book" id="vjBook" aria-label="Reservar este plan">
        <div class="vj-book-price"><span>Desde</span><strong>${formatCOP(plan.precio_base_item)}</strong><small>por persona</small></div>

        <div class="vj-field">
          <label for="bkFecha">Fecha de salida</label>
          <input type="date" id="bkFecha" class="vj-input" min="${CPCShop.sumarDias(CPCShop.hoyISO(), 1)}" value="${fecha}">
        </div>
        <div class="vj-field">
          <label for="bkPersonas">Personas</label>
          <div class="vj-stepper" role="group" aria-label="Número de personas">
            <button type="button" id="bkMenos" aria-label="Menos personas">−</button>
            <input type="number" id="bkPersonas" min="1" max="${Math.max(cupos, 1)}" value="${personas}" aria-live="polite">
            <button type="button" id="bkMas" aria-label="Más personas">+</button>
          </div>
        </div>

        <dl class="vj-book-total" id="bkTotales"></dl>

        <p class="vj-book-alert" id="bkAlert" hidden></p>
        <button type="button" class="btn-primary vj-book-cta" id="bkReservar" ${cupos <= 0 ? 'disabled' : ''}>
          <i class="ti ti-ticket" aria-hidden="true"></i> ${cupos <= 0 ? 'Sin cupos' : 'Reservar ahora'}
        </button>
        <a class="vj-book-alt" href="armar-plan.html?plan=${plan.id_item}" id="bkPersonalizar"><i class="ti ti-adjustments-horizontal" aria-hidden="true"></i> Personalizar este plan</a>
        <button type="button" class="vj-book-link" id="bkAgregar"><i class="ti ti-plus" aria-hidden="true"></i> Agregar y seguir explorando</button>
        <a class="vj-book-wa" href="${CPCShop.WHATSAPP_URL}" target="_blank" rel="noopener"><i class="ti ti-brand-whatsapp" aria-hidden="true"></i> ¿Dudas? Escríbenos</a>
        ${cupos > 0 && cupos <= 10 ? `<p class="vj-book-note"><i class="ti ti-alert-triangle" aria-hidden="true"></i> Quedan solo ${cupos} cupos</p>` : ''}
      </aside>
    </div>

    <div class="vj-mobilebar" aria-hidden="false">
      <div><span>Desde</span><strong>${formatCOP(plan.precio_base_item)}</strong><small>por persona</small></div>
      <a href="#vjBook" class="btn-primary">Reservar</a>
    </div>

    <div class="vj-lightbox" id="vjLightbox" hidden role="dialog" aria-modal="true" aria-label="Galería de fotos">
      <button type="button" class="vj-lb-close" id="lbClose" aria-label="Cerrar"><i class="ti ti-x" aria-hidden="true"></i></button>
      <button type="button" class="vj-lb-nav vj-lb-prev" id="lbPrev" aria-label="Foto anterior"><i class="ti ti-chevron-left" aria-hidden="true"></i></button>
      <figure><img id="lbImg" alt=""><figcaption id="lbCap"></figcaption></figure>
      <button type="button" class="vj-lb-nav vj-lb-next" id="lbNext" aria-label="Foto siguiente"><i class="ti ti-chevron-right" aria-hidden="true"></i></button>
    </div>`;

  actualizarTotales();
}

/** Galería: 1 foto grande + hasta 4 miniaturas; abre el visor al hacer clic */
function galeriaHTML() {
  const fotos = CPCShop.galeria(plan);
  const nombre = escapeHTML(plan.nombre_item);
  const extra = Math.max(fotos.length - 5, 0);
  const grande = `<button type="button" class="vj-gal-item vj-gal-main" data-i="0" aria-label="Ver foto 1 de ${fotos.length}"><img src="${fotos[0]}" alt="${nombre}"></button>`;
  const miniaturas = fotos.slice(1, 5).map((f, i) => `
    <button type="button" class="vj-gal-item" data-i="${i + 1}" aria-label="Ver foto ${i + 2} de ${fotos.length}">
      <img src="${f}" alt="${nombre} — foto ${i + 2}" loading="lazy">
      ${i === 3 && extra ? `<span class="vj-gal-more">+${extra}</span>` : ''}
    </button>`).join('');
  return `
    <div class="vj-gallery vj-gallery--${Math.min(fotos.length, 5)}">
      ${grande}${miniaturas}
      ${fotos.length > 1 ? `<button type="button" class="vj-gal-all" data-i="0"><i class="ti ti-photo" aria-hidden="true"></i> Ver ${fotos.length} fotos</button>` : ''}
    </div>`;
}

/* ════════════════════════════════════════════════════
   GALERÍA / VISOR
════════════════════════════════════════════════════ */
function wireGaleria() {
  const fotos = CPCShop.galeria(plan);
  const lb = $('#vjLightbox'), img = $('#lbImg'), cap = $('#lbCap');
  let idx = 0;
  const mostrar = (i) => {
    idx = (i + fotos.length) % fotos.length;
    img.src = fotos[idx];
    img.alt = `${plan.nombre_item} — foto ${idx + 1}`;
    cap.textContent = `${idx + 1} / ${fotos.length}`;
  };
  const abrir = (i) => { mostrar(i); lb.hidden = false; document.body.style.overflow = 'hidden'; $('#lbClose').focus(); };
  const cerrar = () => { lb.hidden = true; document.body.style.overflow = ''; };

  $$('[data-i]').forEach(b => b.addEventListener('click', () => abrir(Number(b.dataset.i))));
  $('#lbClose').addEventListener('click', cerrar);
  $('#lbPrev').addEventListener('click', () => mostrar(idx - 1));
  $('#lbNext').addEventListener('click', () => mostrar(idx + 1));
  lb.addEventListener('click', e => { if (e.target === lb) cerrar(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') cerrar();
    if (e.key === 'ArrowLeft') mostrar(idx - 1);
    if (e.key === 'ArrowRight') mostrar(idx + 1);
  });
  if (fotos.length < 2) { $('#lbPrev').hidden = true; $('#lbNext').hidden = true; }
}

/* ════════════════════════════════════════════════════
   TARJETA DE RESERVA
════════════════════════════════════════════════════ */
function actualizarTotales() {
  const sub = plan.precio_base_item * personas;
  const iva = Math.round(sub * CPCShop.IVA) / 100;
  $('#bkTotales').innerHTML = `
    <div><dt>${formatCOP(plan.precio_base_item)} × ${personas} ${personas === 1 ? 'persona' : 'personas'}</dt><dd>${formatCOP(sub)}</dd></div>
    <div><dt>IVA (${CPCShop.IVA}%)</dt><dd>${formatCOP(iva)}</dd></div>
    <div class="is-total"><dt>Total estimado</dt><dd>${formatCOP(sub + iva)}</dd></div>`;
  const enlace = $('#bkPersonalizar');
  if (enlace) enlace.href = `armar-plan.html?plan=${plan.id_item}&personas=${personas}${fecha ? '&fecha=' + fecha : ''}`;
}

function setPersonas(n) {
  const max = Math.max(CPCShop.state.items.find(i => i.id_item === plan.id_item).ext.cupos_plan || 1, 1);
  personas = Math.min(Math.max(Number(n) || 1, 1), max);
  $('#bkPersonas').value = personas;
  actualizarTotales();
}

function wireReserva() {
  $('#bkMenos').addEventListener('click', () => setPersonas(personas - 1));
  $('#bkMas').addEventListener('click', () => setPersonas(personas + 1));
  $('#bkPersonas').addEventListener('change', e => setPersonas(e.target.value));
  $('#bkFecha').addEventListener('change', e => { fecha = e.target.value; $('#bkAlert').hidden = true; actualizarTotales(); });

  /** Deja el plan en el carrito con la cantidad exacta (no la duplica si ya estaba) */
  function guardarEnCarrito() {
    const alerta = $('#bkAlert');
    if (!fecha || fecha <= CPCShop.hoyISO()) {
      alerta.textContent = 'Elige una fecha de salida para continuar.';
      alerta.hidden = false;
      $('#bkFecha').focus();
      return false;
    }
    const res = CPCShop.cantidadEnCarrito(plan.id_item)
      ? CPCShop.cambiarCantidad(plan.id_item, personas)
      : CPCShop.agregar(plan.id_item, personas, '');
    if (!res.ok) { alerta.textContent = res.msg; alerta.hidden = false; return false; }
    CPCShop.setMeta({ origen: 'plan', nombre: plan.nombre_item, personas, dias: CPCShop.duracion(plan), fecha_salida: fecha });
    return true;
  }

  $('#bkReservar').addEventListener('click', () => { if (guardarEnCarrito()) location.href = 'reservar.html'; });
  $('#bkAgregar').addEventListener('click', () => {
    if (!guardarEnCarrito()) return;
    mostrarToast(`"${plan.nombre_item}" se agregó a tu selección.`);
  });
}

function mostrarToast(msg) {
  let t = $('#vjToast');
  if (!t) { t = document.createElement('div'); t.id = 'vjToast'; t.className = 'vj-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.innerHTML = `<i class="ti ti-circle-check" aria-hidden="true"></i> ${escapeHTML(msg)} <a href="reservar.html">Ver selección</a>`;
  t.classList.add('show');
  clearTimeout(mostrarToast.t);
  mostrarToast.t = setTimeout(() => t.classList.remove('show'), 4500);
}

/* ════════════════════════════════════════════════════
   SUBMENÚ: resalta la sección visible
════════════════════════════════════════════════════ */
function wireNavSecciones() {
  const links = $$('.vj-subnav a');
  const secs = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  if (!('IntersectionObserver' in window) || !secs.length) return;
  const obs = new IntersectionObserver((entradas) => {
    entradas.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach(a => a.classList.toggle('active', a.dataset.sec === en.target.id));
    });
  }, { rootMargin: '-35% 0px -60% 0px' });
  secs.forEach(s => obs.observe(s));
}
