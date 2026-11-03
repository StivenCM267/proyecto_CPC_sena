/**
 * CPC TURISMO — armar-plan.js
 * "Arma tu propio plan": el viajero elige destino, días y personas, y luego
 * hotel, transporte, actividades y extras. Cada elección se convierte en una
 * línea del carrito con la cantidad correcta (noches × habitaciones, vehículos,
 * personas…) y el total se recalcula al instante. Al continuar, la selección
 * pasa a reservar.html.
 *
 * Con ?plan=ID parte de un plan ya armado para personalizarlo
 * (mismo destino, días, hotel, actividades y transporte).
 */
'use strict';

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

const st = {
  destino: null,      // id_destino
  dias: 4,
  personas: 2,
  habitaciones: 1,
  fecha: '',
  hotel: null,        // id_item o null (sin alojamiento)
  transporte: new Set(),
  actividades: new Set(),
  extras: new Set()
};
let habitacionesManual = false;   // si el usuario la tocó, no se recalcula sola

document.addEventListener('DOMContentLoaded', async () => {
  await CPCShop.init();

  // Destinos que tienen algo para armar (hotel, actividad o transporte propios)
  const destinos = CPCShop.state.destinos.filter(d => d.estado_destino === 'activo' &&
    CPCShop.listar({ destino: d.id_destino }).some(i => i.id_destino_item === d.id_destino && i.tipo_item !== 'PLAN'));

  if (!destinos.length) {
    $('#apRoot').innerHTML = `<div class="vj-empty"><i class="ti ti-map-off"></i><h1>Aún no hay servicios para armar tu plan</h1>
      <p>Estamos preparando nuestra oferta. Mientras tanto, mira los planes disponibles.</p><a href="catalogo.html" class="btn-primary">Ver planes</a></div>`;
    return;
  }

  // Punto de partida: un plan existente (?plan=ID) o el primer destino
  const params = new URLSearchParams(location.search);
  const base = CPCShop.getItem(params.get('plan'));
  if (base && base.tipo_item === 'PLAN') {
    st.destino = base.id_destino_item;
    st.dias = CPCShop.duracion(base);
    st.hotel = base.ext.id_hotel_incluido_plan || null;
    CPCShop.actividadesDe(base).forEach(a => st.actividades.add(a.id_item));
    const t = CPCShop.transporteDe(base); if (t) st.transporte.add(t.id_item);
    $('#apBaseNote').hidden = false;
    $('#apBaseName').textContent = base.nombre_item;
  } else {
    st.destino = destinos[0].id_destino;
    st.hotel = primerHotel(st.destino);
  }
  const p = Number(params.get('personas')); if (p >= 1 && p <= 40) st.personas = p;
  const f = params.get('fecha'); if (f && f > CPCShop.hoyISO()) st.fecha = f;
  st.habitaciones = Math.ceil(st.personas / 2);

  // Select de destinos
  const sel = $('#apDestino');
  sel.innerHTML = destinos.map(d => `<option value="${d.id_destino}">${escapeHTML(d.nombre_destino)}</option>`).join('');
  sel.value = String(st.destino);
  sel.addEventListener('change', () => {
    st.destino = Number(sel.value);
    st.hotel = primerHotel(st.destino); st.transporte.clear(); st.actividades.clear();   // las opciones dependen del destino
    $('#apBaseNote').hidden = true;
    renderTodo();
  });

  $('#apFecha').min = CPCShop.sumarDias(CPCShop.hoyISO(), 1);
  $('#apFecha').value = st.fecha;
  $('#apFecha').addEventListener('change', e => { st.fecha = e.target.value; renderResumen(); });

  steppers();
  $('#apContinuar').addEventListener('click', continuar);
  renderTodo();
});

/* ════════════════════════════════════════════════════
   CÁLCULO DE LÍNEAS (misma lógica para el resumen y para el carrito)
════════════════════════════════════════════════════ */
const nochesDe = () => Math.max(st.dias - 1, 1);
const primerHotel = (destino) => { const h = CPCShop.listar({ tipo: 'HOTEL', destino }).find(x => x.id_destino_item === destino); return h ? h.id_item : null; };

/** Cuántas unidades de cada servicio hay que comprar según el grupo y el viaje */
function cantidadPara(item) {
  switch (item.tipo_item) {
    case 'HOTEL': return nochesDe() * st.habitaciones;
    case 'TRANSPORTE': {
      const cap = Number(item.ext.capacidad_pasajeros_transporte) || 4;
      return Math.ceil(st.personas / cap) * 2;                 // ida y regreso
    }
    default:
      switch (item.unidad_venta_item) {
        case 'por_persona': return st.personas;
        case 'por_dia': return st.personas * st.dias;
        case 'por_noche': return nochesDe();
        default: return 1;
      }
  }
}
function notaPara(item) {
  switch (item.tipo_item) {
    case 'HOTEL': return `${st.habitaciones} hab. × ${nochesDe()} noches`;
    case 'TRANSPORTE': return `Ida y regreso · ${Math.ceil(st.personas / (Number(item.ext.capacidad_pasajeros_transporte) || 4))} vehículo(s)`;
    default: return item.unidad_venta_item === 'por_dia' ? `${st.personas} personas × ${st.dias} días` : (item.unidad_venta_item === 'por_persona' ? `${st.personas} personas` : '');
  }
}
function lineasSeleccion() {
  const ids = [];
  if (st.hotel) ids.push(st.hotel);
  st.transporte.forEach(i => ids.push(i));
  st.actividades.forEach(i => ids.push(i));
  st.extras.forEach(i => ids.push(i));
  return ids.map(getId).filter(Boolean).map(it => ({ item: it, id: it.id_item, cantidad: cantidadPara(it), obs: notaPara(it) }));
}
const getId = id => CPCShop.getItem(id);

/* ════════════════════════════════════════════════════
   RENDER
════════════════════════════════════════════════════ */
function renderTodo() {
  renderHoteles(); renderTransporte(); renderActividades(); renderExtras(); renderResumen();
  $('#apNoches').textContent = `${nochesDe()} ${nochesDe() === 1 ? 'noche' : 'noches'}`;
}

function precioTxt(it) { return `${formatCOP(it.precio_base_item)}<small>${CPCShop.UNIDAD_SUFIJO[it.unidad_venta_item] || ''}</small>`; }

function opcionHTML({ it, tipo, checked, detalle }) {
  return `
    <label class="ap-opt ${checked ? 'is-on' : ''}">
      <input type="${tipo}" name="${tipo === 'radio' ? 'hotel' : 'opt'}" value="${it.id_item}" ${checked ? 'checked' : ''}>
      <span class="ap-opt-img"><img src="${CPCShop.imagen(it)}" alt="" loading="lazy" onerror="this.remove()"><i class="ti ${CPCShop.TIPO_ICON[it.tipo_item]}" aria-hidden="true"></i></span>
      <span class="ap-opt-body">
        <strong>${escapeHTML(it.nombre_item)}</strong>
        <span class="ap-opt-desc">${detalle}</span>
      </span>
      <span class="ap-opt-price">${precioTxt(it)}</span>
      <span class="ap-opt-check" aria-hidden="true"><i class="ti ti-check"></i></span>
    </label>`;
}

function renderHoteles() {
  const hoteles = CPCShop.listar({ tipo: 'HOTEL', destino: st.destino }).filter(h => h.id_destino_item === st.destino);
  const cont = $('#apHoteles');
  if (!hoteles.length) { cont.innerHTML = `<p class="ap-none">No tenemos hoteles para este destino todavía.</p>`; return; }
  cont.innerHTML = hoteles.map(h => opcionHTML({
    it: h, tipo: 'radio', checked: st.hotel === h.id_item,
    detalle: `${'★'.repeat(h.ext.categoria_estrellas_hotel || 0)} · ${escapeHTML(h.ext.ubicacion_hotel || '')} · Hab. ${escapeHTML(h.ext.tipo_habitacion_hotel || '')}`
  })).join('') + `
    <label class="ap-opt ap-opt--none ${st.hotel == null ? 'is-on' : ''}">
      <input type="radio" name="hotel" value="" ${st.hotel == null ? 'checked' : ''}>
      <span class="ap-opt-body"><strong>No necesito alojamiento</strong><span class="ap-opt-desc">Ya tengo dónde quedarme</span></span>
      <span class="ap-opt-check" aria-hidden="true"><i class="ti ti-check"></i></span>
    </label>`;
  $$('input[name="hotel"]', cont).forEach(r => r.addEventListener('change', () => { st.hotel = r.value ? Number(r.value) : null; renderHoteles(); renderResumen(); }));
}

function renderMulti(contId, tipo, setRef, vacio, detalleFn) {
  const lista = CPCShop.listar({ tipo, destino: st.destino }).filter(i => tipo === 'EXTRA' ? true : i.id_destino_item === st.destino);
  const cont = $(contId);
  if (!lista.length) { cont.innerHTML = `<p class="ap-none">${vacio}</p>`; return; }
  cont.innerHTML = lista.map(it => opcionHTML({ it, tipo: 'checkbox', checked: setRef.has(it.id_item), detalle: detalleFn(it) })).join('');
  $$('input[type="checkbox"]', cont).forEach(c => c.addEventListener('change', () => {
    const id = Number(c.value);
    c.checked ? setRef.add(id) : setRef.delete(id);
    c.closest('.ap-opt').classList.toggle('is-on', c.checked);
    renderResumen();
  }));
}
const renderTransporte = () => renderMulti('#apTransporte', 'TRANSPORTE', st.transporte, 'No hay traslados para este destino todavía.',
  it => `${escapeHTML(it.ext.origen_transporte || '')} → ${escapeHTML(it.ext.destino_transporte || '')} · hasta ${it.ext.capacidad_pasajeros_transporte} pax`);
const renderActividades = () => renderMulti('#apActividades', 'ACTIVIDAD', st.actividades, 'No hay actividades para este destino todavía.',
  it => `${escapeHTML(it.ext.duracion_actividad || '')} · ${escapeHTML(it.descripcion_item)}`);
const renderExtras = () => renderMulti('#apExtras', 'EXTRA', st.extras, 'No hay extras disponibles.',
  it => escapeHTML(it.descripcion_item));

function renderResumen() {
  const lineas = lineasSeleccion();
  const sub = lineas.reduce((a, l) => a + l.cantidad * l.item.precio_base_item, 0);
  const iva = Math.round(sub * CPCShop.IVA) / 100;
  const cont = $('#apLineas');

  cont.innerHTML = lineas.length ? lineas.map(l => `
    <li>
      <div><strong>${escapeHTML(l.item.nombre_item)}</strong><span>${escapeHTML(l.obs || CPCShop.TIPO_LABEL[l.item.tipo_item])}</span></div>
      <b>${formatCOP(l.cantidad * l.item.precio_base_item)}</b>
    </li>`).join('') : `<li class="ap-empty"><i class="ti ti-hand-click" aria-hidden="true"></i> Elige un hotel, un traslado o actividades para ver tu plan aquí.</li>`;

  $('#apTrip').textContent = `${CPCShop.destinoCorto(st.destino)} · ${st.dias} días · ${st.personas} ${st.personas === 1 ? 'persona' : 'personas'}`;
  $('#apSub').textContent = formatCOP(sub);
  $('#apIva').textContent = formatCOP(iva);
  $('#apTotal').textContent = formatCOP(sub + iva);
  $('#apPorPersona').textContent = lineas.length ? `≈ ${formatCOP((sub + iva) / st.personas)} por persona` : '';
  $('#apContinuar').disabled = !lineas.length;

  const hay = CPCShop.totalUnidades();
  const aviso = $('#apReemplazo');
  aviso.hidden = !hay;
  if (hay) aviso.textContent = `Ya tienes ${hay} ${hay === 1 ? 'servicio' : 'servicios'} en tu selección; al continuar se reemplazarán por este plan.`;
}

/* ════════════════════════════════════════════════════
   CONTROLES NUMÉRICOS
════════════════════════════════════════════════════ */
function steppers() {
  const bind = (id, get, set, min, max) => {
    const input = $(id);
    const aplicar = (v) => { set(Math.min(Math.max(Number(v) || min, min), max)); input.value = get(); renderTodo(); };
    input.value = get();
    input.addEventListener('change', () => aplicar(input.value));
    $(`[data-for="${id.slice(1)}"][data-d="-1"]`).addEventListener('click', () => aplicar(get() - 1));
    $(`[data-for="${id.slice(1)}"][data-d="1"]`).addEventListener('click', () => aplicar(get() + 1));
  };
  bind('#apDias', () => st.dias, v => { st.dias = v; }, 1, 21);
  bind('#apPersonas', () => st.personas, v => {
    st.personas = v;
    if (!habitacionesManual) st.habitaciones = Math.ceil(v / 2);
    st.habitaciones = Math.min(st.habitaciones, v);
    $('#apHabitaciones').value = st.habitaciones;
  }, 1, 40);
  bind('#apHabitaciones', () => st.habitaciones, v => { st.habitaciones = Math.min(v, st.personas); habitacionesManual = true; }, 1, 40);
}

/* ════════════════════════════════════════════════════
   CONTINUAR → reservar.html
════════════════════════════════════════════════════ */
function continuar() {
  const lineas = lineasSeleccion();
  if (!lineas.length) return;
  CPCShop.reemplazar(
    lineas.map(l => ({ id: l.id, cantidad: l.cantidad, obs: l.obs })),
    { origen: 'armado', nombre: `Plan personalizado — ${CPCShop.destinoCorto(st.destino)}`, personas: st.personas, dias: st.dias, fecha_salida: st.fecha }
  );
  location.href = 'reservar.html';
}
