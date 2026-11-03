/**
 * CPC TURISMO — catalogo.js
 * Catálogo: PLANES ARMADOS (tarjetas que abren plan.html) y SERVICIOS SUELTOS
 * (hoteles, actividades, transporte y extras, con modal de detalle).
 * El carrito, los precios y la reserva viven en js/cpc-shop.js y se
 * completan en reservar.html.
 */
'use strict';

/* ════════════════════════════════════════════════════
   1. DATOS Y UTILIDADES (vienen de CPCShop → misma "BD" que el admin)
════════════════════════════════════════════════════ */
let DESTINOS = [];
let CATALOGO_ITEMS = [];
const SERVICIOS_ADICIONALES = [];
const HOTELES_SERVICIOS = [];   // pares { id_item, id_servicio } (aún sin uso)

// Cupos disponibles = cupos del plan − lo que ya hay en el carrito.
// Se expone como objeto para que `CUPOS_DISPONIBLES[id]` siga funcionando.
const CUPOS_DISPONIBLES = new Proxy({}, {
  get: (_, id) => { const it = CPCShop.getItem(id); return it ? CPCShop.cupos(it) : 0; }
});

function sincronizarConAdmin() {
  CPCShop.sync();
  DESTINOS = CPCShop.state.destinos;
  CATALOGO_ITEMS = CPCShop.state.items;
}

const WHATSAPP_URL = CPCShop.WHATSAPP_URL;
const TIPO_LABEL = CPCShop.TIPO_LABEL;
const TIPO_ICON = CPCShop.TIPO_ICON;
const UNIDAD_LABEL = { unico: 'Cantidad', por_persona: 'Personas', por_noche: 'Noches', por_dia: 'Días' };
const UNIDAD_SUFIJO = CPCShop.UNIDAD_SUFIJO;

const getItem = id => CPCShop.getItem(id);
const getDestinoNombre = id => CPCShop.destinoNombre(id);
function getServiciosDeHotel(id_item) {
  return HOTELES_SERVICIOS.filter(r => r.id_item === id_item)
    .map(r => SERVICIOS_ADICIONALES.find(s => s.id_servicio === r.id_servicio)).filter(Boolean);
}
const agregarItemCotizacion = (id, cantidad, obs) => CPCShop.agregar(id, cantidad, obs);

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

/* Botón flotante: enlaza a la página de reserva y muestra cuántas líneas hay */
function actualizarFab() {
  const fab = document.getElementById('quoteFab');
  const badge = document.getElementById('quoteBadge');
  const n = CPCShop.totalUnidades();
  if (badge) { badge.hidden = n === 0; badge.textContent = n; }
  if (fab) fab.classList.toggle('has-items', n > 0);
}

/* ════════════════════════════════════════════════════
   4. RENDER — CATÁLOGO
════════════════════════════════════════════════════ */

const state = {
  tipo: 'PLAN',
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
    showToast(`"${item.nombre_item}" añadido a tu selección.`);
    renderCatalogo(); // refresca cupos visibles
    actualizarFab();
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


/* ── Tarjeta de PLAN armado (estilo "agencia": foto, qué incluye y precio) ── */
function crearCardPlan(item) {
  const hotel = CPCShop.hotelDe(item);
  const nActs = CPCShop.actividadesDe(item).length;
  const dias = CPCShop.duracion(item), noches = CPCShop.noches(item);
  const cupos = CUPOS_DISPONIBLES[item.id_item];
  const url = `plan.html?id=${item.id_item}`;
  const nombre = escapeHTML(item.nombre_item);

  const article = document.createElement('article');
  article.className = 'plan-card';
  article.dataset.tipo = 'PLAN';
  article.innerHTML = `
    <a class="plan-card-media" href="${url}" aria-label="Ver detalles de ${nombre}">
      <img src="${CPCShop.imagen(item)}" alt="${nombre}" loading="lazy" onerror="this.style.display='none'">
      <span class="plan-card-days"><i class="ti ti-calendar-time" aria-hidden="true"></i> ${dias} días · ${noches} noches</span>
      ${cupos <= 5 ? `<span class="plan-card-flag">${cupos <= 0 ? 'Sin cupos' : 'Últimos ' + cupos + ' cupos'}</span>` : ''}
    </a>
    <div class="plan-card-body">
      <span class="plan-card-dest"><i class="ti ti-map-pin" aria-hidden="true"></i> ${escapeHTML(CPCShop.destinoNombre(item.id_destino_item))}</span>
      <h3 class="plan-card-title"><a href="${url}">${nombre}</a></h3>
      <p class="plan-card-desc">${escapeHTML(item.descripcion_item)}</p>
      <ul class="plan-card-incl" aria-label="Incluye">
        ${hotel ? `<li><i class="ti ti-bed" aria-hidden="true"></i> ${escapeHTML(hotel.nombre_item)} · ${hotel.ext.categoria_estrellas_hotel}★</li>` : ''}
        <li><i class="ti ti-plane" aria-hidden="true"></i> ${escapeHTML(item.ext.medio_transporte_plan || '—')}</li>
        <li><i class="ti ti-tools-kitchen-2" aria-hidden="true"></i> ${escapeHTML(item.ext.alimentacion_plan || '—')}</li>
        ${nActs ? `<li><i class="ti ti-trekking" aria-hidden="true"></i> ${nActs} actividad${nActs > 1 ? 'es' : ''} incluida${nActs > 1 ? 's' : ''}</li>` : ''}
      </ul>
      <div class="plan-card-foot">
        <div class="plan-card-price"><span>Desde</span><strong>${formatCOP(item.precio_base_item)}</strong><small>por persona</small></div>
        <a class="plan-card-cta" href="${url}">Ver detalles <i class="ti ti-arrow-right" aria-hidden="true"></i></a>
      </div>
    </div>`;
  return article;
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
  grid.classList.toggle('cat-grid--planes', state.tipo === 'PLAN');
  visibles.forEach(item => grid.appendChild(item.tipo_item === 'PLAN' ? crearCardPlan(item) : crearCard(item)));

  empty.hidden = visibles.length > 0;
  grid.hidden = visibles.length === 0;

  const counter = document.getElementById('catCounter');
  if (counter) {
    const noun = state.tipo === 'PLAN' ? ['plan', 'planes'] : ['servicio', 'servicios'];
    counter.textContent = `${visibles.length} ${visibles.length === 1 ? noun[0] : noun[1]}`;
  }
}

/* ════════════════════════════════════════════════════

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
    showToast(`"${currentItem.nombre_item}" añadido a tu selección.`);
    cerrar();
    renderCatalogo();
    actualizarFab();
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
  await CPCShop.init();
  sincronizarConAdmin();

  // Un link antiguo (catalogo.html?item=ID) a un plan ahora abre su página de detalle
  const params = new URLSearchParams(location.search);
  const focusParam = Number(params.get('item'));
  if (focusParam) {
    const it = getItem(focusParam);
    if (it && it.tipo_item === 'PLAN') { location.replace(`plan.html?id=${focusParam}`); return; }
    if (it) { state.focusId = focusParam; state.tipo = it.tipo_item; }
  }
  const focusBanner = document.getElementById('catFocusBanner');
  if (focusBanner) focusBanner.hidden = state.focusId == null;
  const focusClearBtn = document.getElementById('catFocusClear');
  if (focusClearBtn) {
    focusClearBtn.addEventListener('click', () => {
      state.focusId = null;
      if (focusBanner) focusBanner.hidden = true;
      history.replaceState(null, '', location.pathname);
      renderCatalogo();
    });
  }

  // Destinos (solo los activos)
  const destinoSelect = document.getElementById('catDestinoSelect');
  if (destinoSelect) {
    DESTINOS.filter(d => d.estado_destino === 'activo').forEach(d => {
      const opt = document.createElement('option');
      opt.value = String(d.id_destino);
      opt.textContent = d.nombre_destino;
      destinoSelect.appendChild(opt);
    });
    destinoSelect.addEventListener('change', () => { state.destino = destinoSelect.value; renderCatalogo(); });
  }

  // Filtros por tipo (arranca en "Planes")
  const pills = document.querySelectorAll('.cat-toolbar .planes-filtro');
  pills.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filtro === state.tipo);
    btn.addEventListener('click', () => {
      pills.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.tipo = btn.dataset.filtro;
      renderCatalogo();
    });
  });

  // Búsqueda
  const searchInput = document.getElementById('catSearch');
  if (searchInput) searchInput.addEventListener('input', () => { state.q = searchInput.value; renderCatalogo(); });

  document.addEventListener('cpc:cart', actualizarFab);
  window.addEventListener('storage', () => { CPCShop.refrescar(); actualizarFab(); renderCatalogo(); });

  // Esta es una página aparte: mantener resaltado "Planes" en el nav
  window.addEventListener('scroll', () => {
    document.querySelectorAll('.nav-link, .mobile-link').forEach(l => l.classList.toggle('active', l.dataset.section === 'catalogo'));
  }, { passive: true });

  renderCatalogo();
  actualizarFab();
});
