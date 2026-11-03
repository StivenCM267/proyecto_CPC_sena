/**
 * CPC TURISMO — admin.js
 * Panel de Administración / CRUD
 * ------------------------------------------------------------------
 * Este panel funciona 100% en el navegador (sin backend/API real).
 * Los datos se inicializan a partir del dump `cpc_turismo.sql` y se
 * guardan en localStorage para persistir entre sesiones en este
 * mismo navegador. Para producción real, estas funciones de
 * lectura/escritura deben reemplazarse por llamadas fetch() a tu
 * API/PHP que hable con la base de datos MySQL/MariaDB.
 * ------------------------------------------------------------------
 */
'use strict';

/* ════════════════════════════════════════════════════
   0. UTILIDADES
════════════════════════════════════════════════════ */
const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

// Evita reconstruir toda la tabla en cada tecla presionada en un buscador
// (antes cada input disparaba un innerHTML + re-bind de todos los botones
// de la tabla al instante; con esto espera a que la persona haga una pausa
// breve al escribir).
function debounce(fn, wait = 220) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

// formatCOP, formatDate y escapeHTML ahora viven en js/main.js (cárgalo antes de este archivo)
function formatDateTime(d) {
  if (!d) return '—';
  const date = new Date(d.replace(' ', 'T'));
  if (isNaN(date)) return d;
  return date.toLocaleString('es-CO', { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}
function todayISO() { return new Date().toISOString().slice(0, 10); }
function nowSQL() { return new Date().toISOString().slice(0, 19).replace('T', ' '); }

/* ════════════════════════════════════════════════════
   1. DATOS Y PERSISTENCIA
   Se comparten con TODO el sitio a través de js/cpc-seed.js
   (mismo localStorage, misma sesión). Los datos "de fábrica" ahora
   se leen de los .json en /data (ver js/cpc-seed.js) mediante
   fetch(), por lo que DB se inicializa en null y sólo queda listo
   una vez que el arranque (abajo, sección 15) espera a "CPC.ready".
════════════════════════════════════════════════════ */
const DB_KEY = CPC.DB_KEY;
let DB = null;
function saveDB() { CPC.saveDB(DB); }

function nextId(entityKey) {
  const cfg = ENTITIES[entityKey];
  const list = DB[entityKey];
  if (!list.length) return 1;
  return Math.max(...list.map(r => Number(r[cfg.pk]) || 0)) + 1;
}

/* ════════════════════════════════════════════════════
   3. CONFIGURACIÓN DE ENTIDADES
════════════════════════════════════════════════════ */
const TIPO_DOC = ['CC', 'TI', 'CE', 'PA', 'RC'];

const ENTITIES = {

  destinos: {
    label: 'Destinos', labelSingular: 'Destino', icon: 'ti-map-pin', group: 'General', pk: 'id_destino',
    displayField: 'nombre_destino',
    fields: [
      { key: 'nombre_destino', label: 'Nombre del destino', type: 'text', required: true, full: true },
      { key: 'descripcion_destino', label: 'Descripción', type: 'textarea', required: true, full: true },
      { key: 'imagen_destino', label: 'Ruta de imagen', type: 'text', placeholder: 'destinos/mi-imagen.jpg' },
      { key: 'estado_destino', label: 'Estado', type: 'select', options: ['activo', 'inactivo'], default: 'activo', required: true }
    ],
    columns: ['id_destino', 'nombre_destino', 'descripcion_destino', 'estado_destino']
  },

  colegios: {
    label: 'Colegios', labelSingular: 'Colegio', icon: 'ti-school', group: 'General', pk: 'id_colegio',
    displayField: 'nombre_colegio',
    fields: [
      { key: 'nombre_colegio', label: 'Nombre del colegio', type: 'text', required: true, full: true },
      { key: 'correo_colegio', label: 'Correo de contacto', type: 'email' },
      { key: 'tel_colegio', label: 'Teléfono', type: 'text', required: true },
      { key: 'direccion_colegio', label: 'Dirección', type: 'text', required: true, full: true },
      { key: 'num_estudiantes_colegio', label: 'N.º de estudiantes', type: 'number', required: true, min: 0 },
      { key: 'id_estado_colegio', label: 'Estado', type: 'fk', fk: 'estados_colegio', required: true, default: 1 }
    ],
    columns: ['id_colegio', 'nombre_colegio', 'tel_colegio', 'num_estudiantes_colegio', 'id_estado_colegio']
  },

  curso: {
    label: 'Cursos', labelSingular: 'Curso', icon: 'ti-users-group', group: 'General', pk: 'id_curso',
    displayField: 'nombre_curso',
    fields: [
      { key: 'nombre_curso', label: 'Nombre del curso', type: 'text', required: true, placeholder: 'Ej: 11-A' },
      { key: 'id_colegio_curso', label: 'Colegio', type: 'fk', fk: 'colegios', required: true }
    ],
    columns: ['id_curso', 'nombre_curso', 'id_colegio_curso']
  },

  usuarios: {
    label: 'Usuarios', labelSingular: 'Usuario', icon: 'ti-users', group: 'General', pk: 'id_usuario',
    displayField: 'nombres_usuario',
    fields: [
      { key: 'nombres_usuario', label: 'Nombres completos', type: 'text', required: true, full: true },
      { key: 'correo_usuario', label: 'Correo electrónico', type: 'email', required: true },
      { key: 'contrasena_usuario', label: 'Contraseña', type: 'password', required: true, requiredOnCreateOnly: true, hint: 'Déjalo vacío al editar para no cambiarla.' },
      { key: 'telefono_usuario', label: 'Teléfono', type: 'text' },
      { key: 'tipo_documento_usuario', label: 'Tipo de documento', type: 'select', options: TIPO_DOC, required: true, default: 'CC' },
      { key: 'numero_documento_usuario', label: 'N.º de documento', type: 'text', required: true },
      { key: 'id_rol_usuario', label: 'Rol', type: 'fk', fk: 'roles', required: true, default: 2 },
      { key: 'id_estado_usuario', label: 'Estado', type: 'fk', fk: 'estados_usuario', required: true, default: 1 },
      { key: 'id_colegio_usuario', label: 'Colegio (opcional)', type: 'fk', fk: 'colegios', nullable: true },
      { key: 'id_curso_pertenece_usuario', label: 'Curso (opcional)', type: 'fk', fk: 'curso', nullable: true }
    ],
    columns: ['id_usuario', 'nombres_usuario', 'correo_usuario', 'id_rol_usuario', 'id_estado_usuario']
  },

  catalogo_items: {
    label: 'Catálogo de servicios', labelSingular: 'Servicio', icon: 'ti-category', group: 'General', pk: 'id_item',
    displayField: 'nombre_item',
    isCatalog: true, // usa formulario especial (ver renderCatalogoFormFields)
    fields: [
      { key: 'tipo_item', label: 'Tipo de servicio', type: 'select', options: ['PLAN', 'HOTEL', 'ACTIVIDAD', 'TRANSPORTE', 'EXTRA'], required: true, full: true, default: 'PLAN' },
      { key: 'nombre_item', label: 'Nombre', type: 'text', required: true, full: true },
      { key: 'descripcion_item', label: 'Descripción', type: 'textarea', full: true },
      { key: 'precio_base_item', label: 'Precio base (COP)', type: 'number', required: true, min: 0, step: '0.01' },
      { key: 'unidad_venta_item', label: 'Unidad de venta', type: 'select', options: ['unico', 'por_persona', 'por_noche', 'por_dia'], required: true, default: 'unico' },
      { key: 'id_destino_item', label: 'Destino (opcional)', type: 'fk', fk: 'destinos', nullable: true },
      { key: 'imagen_item', label: 'Ruta de imagen', type: 'text' },
      { key: 'estado_item', label: 'Estado', type: 'select', options: ['activo', 'inactivo'], default: 'activo', required: true }
    ],
    columns: ['id_item', 'tipo_item', 'nombre_item', 'precio_base_item', 'unidad_venta_item', 'estado_item']
  },

  cotizaciones: {
    label: 'Cotizaciones', labelSingular: 'Cotización', icon: 'ti-file-invoice', group: 'Ventas', pk: 'id_cotizacion',
    displayField: 'id_cotizacion',
    fields: [
      { key: 'id_usuario_cotizacion', label: 'Usuario (vacío = invitado)', type: 'fk', fk: 'usuarios', nullable: true },
      { key: 'id_destino_principal_cotizacion', label: 'Destino principal', type: 'fk', fk: 'destinos', required: true },
      { key: 'estado_cotizacion', label: 'Estado', type: 'select', options: ['abierto', 'confirmado', 'abandonado'], default: 'abierto', required: true },
      { key: 'porcentaje_impuesto_cotizacion', label: '% Impuesto', type: 'number', step: '0.01', default: 19, required: true },
      { key: 'subtotal_cotizacion', label: 'Subtotal (COP)', type: 'number', step: '0.01', default: 0, readonly: true, hint: 'Se calcula solo a partir de los servicios de la venta. No se edita aquí.' },
      { key: 'descuento_cotizacion', label: 'Descuento (COP)', type: 'number', step: '0.01', default: 0 },
      { key: 'impuesto_cotizacion', label: 'Impuesto (COP)', type: 'number', step: '0.01', default: 0, readonly: true, hint: 'Se calcula solo: subtotal − descuento, más el % de impuesto.' },
      { key: 'total_cotizacion', label: 'Total (COP)', type: 'number', step: '0.01', default: 0, readonly: true, hint: 'Se calcula solo. No se edita aquí.' }
    ],
    columns: ['id_cotizacion', 'id_usuario_cotizacion', 'id_destino_principal_cotizacion', 'estado_cotizacion', 'total_cotizacion']
  },

  detalles_ventas: {
    label: 'Detalles de cotización', labelSingular: 'Detalle', icon: 'ti-list-details', group: 'Ventas', pk: 'id_detalle_venta',
    displayField: 'id_detalle_venta', hidden: true, // se gestiona desde "Ver detalle" en Ventas, no como sección propia
    fields: [
      { key: 'id_cotizacion_detalle', label: 'Cotización', type: 'fk', fk: 'cotizaciones', required: true },
      { key: 'id_item_detalle', label: 'Servicio del catálogo', type: 'fk', fk: 'catalogo_items', required: true },
      { key: 'cantidad_detalle', label: 'Cantidad', type: 'number', required: true, min: 1, default: 1 },
      { key: 'precio_unitario_detalle', label: 'Precio unitario (COP)', type: 'number', step: '0.01', required: true },
      { key: 'descuento_detalle', label: 'Descuento (COP)', type: 'number', step: '0.01', default: 0 },
      { key: 'observaciones_detalle', label: 'Observaciones', type: 'textarea', full: true }
    ],
    columns: ['id_detalle_venta', 'id_cotizacion_detalle', 'id_item_detalle', 'cantidad_detalle', 'precio_unitario_detalle', 'subtotal_calc']
  },

  ventas: {
    label: 'Ventas', labelSingular: 'Venta', icon: 'ti-receipt', group: 'Ventas', pk: 'id_venta',
    displayField: 'id_venta',
    fields: [
      { key: 'id_cotizacion_venta', label: 'Cotización confirmada', type: 'fk', fk: 'cotizaciones', required: true, fkFilter: { field: 'estado_cotizacion', equals: 'confirmado' } },
      { key: 'id_usuario_venta', label: 'Usuario', type: 'fk', fk: 'usuarios', required: true },
      { key: 'id_metodo_pago_venta', label: 'Método de pago', type: 'fk', fk: 'metodos_pagos', required: true },
      { key: 'id_estado_venta', label: 'Estado de la venta', type: 'fk', fk: 'estados_ventas', required: true, default: 1 },
      { key: 'id_colegio_venta', label: 'Colegio (si es viaje de graduación)', type: 'fk', fk: 'colegios', nullable: true }
    ],
    columns: ['id_venta', 'fecha_venta', 'id_usuario_venta', 'id_metodo_pago_venta', 'id_estado_venta']
  },

  reservas: {
    label: 'Reservas', labelSingular: 'Reserva', icon: 'ti-calendar-event', group: 'Ventas', pk: 'id_reserva',
    displayField: 'id_reserva',
    fields: [
      { key: 'id_detalle_venta_reserva', label: 'Detalle de venta/cotización', type: 'fk', fk: 'detalles_ventas', required: true },
      { key: 'fecha_inicio_reserva', label: 'Fecha inicio', type: 'date', required: true },
      { key: 'fecha_fin_reserva', label: 'Fecha fin', type: 'date', required: true },
      { key: 'estado_reserva', label: 'Estado', type: 'select', options: ['confirmada', 'cancelada'], default: 'confirmada', required: true }
    ],
    columns: ['id_reserva', 'id_detalle_venta_reserva', 'fecha_inicio_reserva', 'fecha_fin_reserva', 'estado_reserva']
  },

  abonos: {
    label: 'Abonos', labelSingular: 'Abono', icon: 'ti-cash', group: 'Ventas', pk: 'id_abono',
    displayField: 'id_abono',
    fields: [
      { key: 'fecha_abono', label: 'Fecha', type: 'date', required: true },
      { key: 'valor_abono', label: 'Valor (COP)', type: 'number', step: '0.01', required: true, min: 0 },
      { key: 'id_usuario_abono', label: 'Usuario que abona', type: 'fk', fk: 'usuarios', required: true },
      { key: 'id_venta_abono', label: 'Venta asociada', type: 'fk', fk: 'ventas', required: true }
    ],
    columns: ['id_abono', 'fecha_abono', 'valor_abono', 'id_usuario_abono', 'id_venta_abono']
  },

  boletas: {
    label: 'Boletas', labelSingular: 'Boleta', icon: 'ti-ticket', group: 'Ventas', pk: 'id_boleta',
    displayField: 'num_boleta',
    fields: [
      { key: 'num_boleta', label: 'N.º de boleta', type: 'text', required: true, full: true },
      { key: 'id_usuario_boleta', label: 'Usuario', type: 'fk', fk: 'usuarios', required: true }
    ],
    columns: ['id_boleta', 'num_boleta', 'id_usuario_boleta']
  },

  roles: {
    label: 'Roles', labelSingular: 'Rol', icon: 'ti-shield-lock', group: 'Configuración', pk: 'id_rol',
    displayField: 'nombre_rol',
    fields: [{ key: 'nombre_rol', label: 'Nombre del rol', type: 'text', required: true, full: true }],
    columns: ['id_rol', 'nombre_rol']
  },
  estados_usuario: {
    label: 'Estados de usuario', labelSingular: 'Estado de usuario', icon: 'ti-toggle-right', group: 'Configuración', pk: 'id_estado_usuario',
    displayField: 'descripcion_estado',
    fields: [{ key: 'descripcion_estado', label: 'Descripción', type: 'text', required: true, full: true }],
    columns: ['id_estado_usuario', 'descripcion_estado']
  },
  estados_colegio: {
    label: 'Estados de colegio', labelSingular: 'Estado de colegio', icon: 'ti-toggle-right', group: 'Configuración', pk: 'id_estado_colegio',
    displayField: 'descripcion_estado',
    fields: [{ key: 'descripcion_estado', label: 'Descripción', type: 'text', required: true, full: true }],
    columns: ['id_estado_colegio', 'descripcion_estado']
  },
  estados_ventas: {
    label: 'Estados de venta', labelSingular: 'Estado de venta', icon: 'ti-toggle-right', group: 'Configuración', pk: 'id_estado_venta',
    displayField: 'descripcion_estado',
    fields: [{ key: 'descripcion_estado', label: 'Descripción', type: 'text', required: true, full: true }],
    columns: ['id_estado_venta', 'descripcion_estado']
  },
  metodos_pagos: {
    label: 'Métodos de pago', labelSingular: 'Método de pago', icon: 'ti-credit-card', group: 'Configuración', pk: 'id_metodo_pago',
    displayField: 'nombre_metodo',
    fields: [{ key: 'nombre_metodo', label: 'Nombre del método', type: 'text', required: true, full: true }],
    columns: ['id_metodo_pago', 'nombre_metodo']
  },
  servicios_adicionales: {
    label: 'Servicios adicionales', labelSingular: 'Servicio adicional', icon: 'ti-plus', group: 'Configuración', pk: 'id_servicio',
    displayField: 'nombre_servicio',
    fields: [{ key: 'nombre_servicio', label: 'Nombre del servicio', type: 'text', required: true, full: true, placeholder: 'Ej: Wifi, Piscina, Parqueadero' }],
    columns: ['id_servicio', 'nombre_servicio']
  }
};

const CATALOG_SUBTYPES = {
  PLAN: [
    { key: 'ext_duracion_dias_plan', label: 'Duración (días)', type: 'number', required: true, min: 1 },
    { key: 'ext_cupos_plan', label: 'Cupos disponibles', type: 'number', required: true, min: 0 },
    { key: 'ext_medio_transporte_plan', label: 'Medio de transporte', type: 'text', required: true },
    { key: 'ext_alimentacion_plan', label: 'Alimentación incluida', type: 'text' },
    { key: 'ext_id_hotel_incluido_plan', label: 'Hotel incluido (opcional)', type: 'fk-hotel', nullable: true },
    // ── Contenido de la página de detalle (plan.html). Todo es opcional: si falta, esa sección se oculta ──
    { key: 'ext_ids_actividades_plan', label: 'IDs de actividades incluidas', type: 'text', placeholder: 'Ej: 4,5 (ver el ID en el listado del catálogo)' },
    { key: 'ext_id_transporte_incluido_plan', label: 'ID del transporte incluido (opcional)', type: 'number', min: 1 },
    { key: 'ext_galeria_plan', label: 'Galería de fotos (una ruta por línea)', type: 'textarea', full: true, placeholder: 'imagenes/foto1.jpg\nimagenes/foto2.jpg' },
    { key: 'ext_itinerario_plan', label: 'Itinerario (un día por línea: Título | Descripción)', type: 'textarea', full: true, placeholder: 'Llegada | Traslado al hotel y tarde libre\nCiudad amurallada | City tour guiado' },
    { key: 'ext_incluye_plan', label: 'Qué incluye (uno por línea)', type: 'textarea', full: true },
    { key: 'ext_no_incluye_plan', label: 'Qué no incluye (uno por línea)', type: 'textarea', full: true }
  ],
  HOTEL: [
    { key: 'ext_categoria_estrellas_hotel', label: 'Categoría (estrellas)', type: 'number', required: true, min: 1, max: 5 },
    { key: 'ext_precio_noche_hotel', label: 'Precio por noche (COP)', type: 'number', step: '0.01', required: true },
    { key: 'ext_precio_persona_hotel', label: 'Precio por persona (COP)', type: 'number', step: '0.01' },
    { key: 'ext_tipo_habitacion_hotel', label: 'Tipo de habitación', type: 'text', required: true },
    { key: 'ext_ubicacion_hotel', label: 'Ubicación', type: 'text' }
  ],
  ACTIVIDAD: [
    { key: 'ext_duracion_actividad', label: 'Duración', type: 'text', required: true, placeholder: 'Ej: 4 horas, Día completo' },
    { key: 'ext_video_actividad', label: 'Video (ruta/URL opcional)', type: 'text' },
    { key: 'ext_imagen_actividad', label: 'Imagen (ruta opcional)', type: 'text' }
  ],
  TRANSPORTE: [
    { key: 'ext_tipo_transporte', label: 'Tipo de transporte', type: 'text', required: true, placeholder: 'Ej: aeropuerto-hotel' },
    { key: 'ext_origen_transporte', label: 'Origen', type: 'text' },
    { key: 'ext_destino_transporte', label: 'Destino', type: 'text' },
    { key: 'ext_capacidad_pasajeros_transporte', label: 'Capacidad de pasajeros', type: 'number', min: 1 }
  ],
  EXTRA: [
    { key: 'ext_categoria_extra', label: 'Categoría', type: 'text', required: true, placeholder: 'Ej: seguro, equipaje, guia_privado' },
    { key: 'ext_detalle_extra', label: 'Detalle', type: 'textarea', full: true },
    { key: 'ext_dias_vigencia_extra', label: 'Días de vigencia', type: 'number', min: 0 }
  ]
};

const NAV_GROUPS = ['General', 'Ventas', 'Configuración'];

/* ════════════════════════════════════════════════════
   4. HELPERS DE DATOS (FK, búsqueda, etc.)
════════════════════════════════════════════════════ */
function getRecord(entityKey, id) {
  const cfg = ENTITIES[entityKey];
  return DB[entityKey].find(r => String(r[cfg.pk]) === String(id));
}
function getFkLabel(fkEntityKey, id) {
  if (id === null || id === undefined || id === '') return null;
  const cfg = ENTITIES[fkEntityKey];
  const rec = getRecord(fkEntityKey, id);
  if (!rec) return `#${id} (no encontrado)`;
  return rec[cfg.displayField];
}
function fkOptionsHTML(fkEntityKey, selectedValue, includeEmpty, filter) {
  const cfg = ENTITIES[fkEntityKey];
  let html = '';
  if (includeEmpty) html += `<option value="">— Ninguno —</option>`;
  let records = DB[fkEntityKey];
  if (filter) {
    // Siempre se incluye el valor ya seleccionado (aunque ya no cumpla el
    // filtro), para no perder/ocultar en silencio un dato ya guardado.
    records = records.filter(rec => String(rec[filter.field]) === String(filter.equals) || String(rec[cfg.pk]) === String(selectedValue));
  }
  records.forEach(rec => {
    const val = rec[cfg.pk];
    const sel = String(selectedValue) === String(val) ? 'selected' : '';
    html += `<option value="${val}" ${sel}>#${val} — ${escapeHTML(rec[cfg.displayField])}</option>`;
  });
  if (filter && !records.length) {
    html = `<option value="">— No hay ${cfg.label.toLowerCase()} con estado "${filter.equals}" —</option>` + html;
  }
  return html;
}
function computeDetalleSubtotal(d) {
  return (Number(d.cantidad_detalle) || 0) * (Number(d.precio_unitario_detalle) || 0) - (Number(d.descuento_detalle) || 0);
}

/* ════════════════════════════════════════════════════
   5. ESTADO DE NAVEGACIÓN
════════════════════════════════════════════════════ */
let currentSection = 'dashboard';
let currentSearch = '';

/* ════════════════════════════════════════════════════
   6. SIDEBAR
════════════════════════════════════════════════════ */
function renderSidebar() {
  const nav = $('#sidebarNav');
  let html = `
    <button class="nav-item ${currentSection === 'dashboard' ? 'active' : ''}" data-nav="dashboard">
      <i class="ti ti-layout-dashboard"></i> Panel general
    </button>
  `;
  NAV_GROUPS.forEach(group => {
    const items = Object.entries(ENTITIES).filter(([, cfg]) => cfg.group === group && !cfg.hidden);
    if (!items.length) return;
    html += `<div class="nav-group-title">${group}</div>`;
    items.forEach(([key, cfg]) => {
      html += `
        <button class="nav-item ${currentSection === key ? 'active' : ''}" data-nav="${key}">
          <i class="ti ${cfg.icon}"></i> ${cfg.label}
          <span class="nav-badge">${DB[key].length}</span>
        </button>`;
    });
  });
  nav.innerHTML = html;
  $$('.nav-item[data-nav]', nav).forEach(btn => {
    btn.addEventListener('click', () => {
      navigate(btn.dataset.nav);
      closeSidebarMobile();
    });
  });
}

function navigate(section) {
  currentSection = section;
  currentSearch = '';
  renderSidebar();
  if (section === 'dashboard') renderDashboard();
  else renderEntitySection(section);
  $('#adminContent').scrollTop = 0;
}

/* ════════════════════════════════════════════════════
   7. DASHBOARD
════════════════════════════════════════════════════ */
function renderDashboard() {
  const totalVentasConfirmadas = DB.cotizaciones.filter(c => c.estado_cotizacion === 'confirmado')
    .reduce((sum, c) => sum + Number(c.total_cotizacion || 0), 0);
  const cotizacionesAbiertas = DB.cotizaciones.filter(c => c.estado_cotizacion === 'abierto').length;
  const usuariosActivos = DB.usuarios.filter(u => Number(u.id_estado_usuario) === 1).length;

  $('#topbarTitle').textContent = 'Panel general';
  $('#topbarSub').textContent = 'Resumen de la operación de CPC Turismo';
  $('#topbarActions').innerHTML = '';

  const ultimasVentas = [...DB.ventas].sort((a, b) => new Date(b.fecha_venta) - new Date(a.fecha_venta)).slice(0, 5);
  const ultimosUsuarios = [...DB.usuarios].sort((a, b) => b.id_usuario - a.id_usuario).slice(0, 5);

  $('#adminContent').innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon stat-icon--blue"><i class="ti ti-map-pin"></i></div>
        <div><div class="stat-value">${DB.destinos.length}</div><div class="stat-label">Destinos activos</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon--yellow"><i class="ti ti-category"></i></div>
        <div><div class="stat-value">${DB.catalogo_items.length}</div><div class="stat-label">Servicios en catálogo</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon--green"><i class="ti ti-users"></i></div>
        <div><div class="stat-value">${usuariosActivos}</div><div class="stat-label">Usuarios activos</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon--blue"><i class="ti ti-file-invoice"></i></div>
        <div><div class="stat-value">${cotizacionesAbiertas}</div><div class="stat-label">Cotizaciones abiertas</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon--green"><i class="ti ti-cash"></i></div>
        <div><div class="stat-value">${formatCOP(totalVentasConfirmadas)}</div><div class="stat-label">Total en ventas confirmadas</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon--red"><i class="ti ti-receipt"></i></div>
        <div><div class="stat-value">${DB.ventas.length}</div><div class="stat-label">Ventas registradas</div></div>
      </div>
    </div>

    <div class="dash-grid">
      <div class="panel-card">
        <div class="panel-header"><h2><i class="ti ti-receipt-2"></i> Últimas ventas</h2></div>
        <div style="padding: 1rem 1.35rem;">
          <div class="mini-list">
            ${ultimasVentas.length ? ultimasVentas.map(v => `
              <div class="mini-row">
                <div>
                  <strong>Venta #${v.id_venta}</strong> — ${escapeHTML(getFkLabel('usuarios', v.id_usuario_venta) || 'N/A')}
                  <div class="muted">${formatDateTime(v.fecha_venta)}</div>
                </div>
                <span class="badge badge--${(getFkLabel('estados_ventas', v.id_estado_venta) || '').toLowerCase()}">${escapeHTML(getFkLabel('estados_ventas', v.id_estado_venta) || '—')}</span>
              </div>
            `).join('') : '<p class="cell-muted">Aún no hay ventas registradas.</p>'}
          </div>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-header"><h2><i class="ti ti-user-plus"></i> Usuarios recientes</h2></div>
        <div style="padding: 1rem 1.35rem;">
          <div class="mini-list">
            ${ultimosUsuarios.map(u => `
              <div class="mini-row">
                <div>
                  <strong>${escapeHTML(u.nombres_usuario)}</strong>
                  <div class="muted">${escapeHTML(u.correo_usuario)}</div>
                </div>
                <span class="badge badge--${Number(u.id_estado_usuario) === 1 ? 'activo' : 'inactivo'}">${escapeHTML(getFkLabel('estados_usuario', u.id_estado_usuario) || '—')}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

/* ════════════════════════════════════════════════════
   8. LISTADO / TABLA POR ENTIDAD
════════════════════════════════════════════════════ */
function cellValue(entityKey, cfg, row, colKey) {
  if (colKey === 'subtotal_calc') return formatCOP(computeDetalleSubtotal(row));

  const fieldCfg = cfg.fields.find(f => f.key === colKey);
  let raw = row[colKey];

  if (fieldCfg && fieldCfg.type === 'fk') {
    const label = getFkLabel(fieldCfg.fk, raw);
    return label ? escapeHTML(label) : '<span class="cell-muted">— Invitado / Sin asignar —</span>';
  }
  if (colKey === 'tipo_item') return `<span class="badge badge--tipo-${raw}">${raw}</span>`;
  if (['estado_item', 'estado_destino'].includes(colKey)) return `<span class="badge badge--${raw}">${raw === 'activo' ? 'Activo' : 'Inactivo'}</span>`;
  if (['estado_cotizacion', 'estado_reserva'].includes(colKey)) return `<span class="badge badge--${raw}">${raw}</span>`;
  if (colKey === 'id_estado_venta') return `<span class="badge badge--${(getFkLabel('estados_ventas', raw) || '').toLowerCase()}">${escapeHTML(getFkLabel('estados_ventas', raw) || '—')}</span>`;
  if (colKey.startsWith('precio') || colKey.startsWith('valor') || colKey.startsWith('total') || colKey.startsWith('subtotal') || colKey.startsWith('descuento') || colKey.startsWith('impuesto')) {
    return `<span class="cell-strong">${formatCOP(raw)}</span>`;
  }
  if (colKey.startsWith('fecha_') && colKey.includes('venta') === false && (colKey.includes('fecha_inicio') || colKey.includes('fecha_fin') || colKey === 'fecha_abono')) {
    return formatDate(raw);
  }
  if (colKey === 'fecha_venta') return formatDateTime(raw);
  if (colKey.includes('descripcion') && String(raw || '').length > 60) {
    return `<span class="cell-trunc" title="${escapeHTML(raw)}">${escapeHTML(raw)}</span>`;
  }
  if (raw === null || raw === undefined || raw === '') return '<span class="cell-muted">—</span>';
  return escapeHTML(raw);
}

function columnLabel(cfg, colKey) {
  if (colKey === 'subtotal_calc') return 'Subtotal';
  const f = cfg.fields.find(f => f.key === colKey);
  return f ? f.label : colKey.replace(/^id_/, '').replace(/_/g, ' ');
}

function rowSearchText(cfg, row) {
  return cfg.columns.map(c => {
    const f = cfg.fields.find(f => f.key === c);
    if (f && f.type === 'fk') return getFkLabel(f.fk, row[c]) || '';
    return row[c];
  }).join(' ').toLowerCase();
}

function renderEntitySection(entityKey) {
  const cfg = ENTITIES[entityKey];
  $('#topbarTitle').textContent = cfg.label;
  $('#topbarSub').textContent = `${DB[entityKey].length} registro(s) en total`;
  $('#topbarActions').innerHTML = `
    <div class="admin-search">
      <i class="ti ti-search"></i>
      <input type="text" id="entitySearch" placeholder="Buscar en ${cfg.label.toLowerCase()}...">
    </div>
    <button class="btn-new" id="btnNewRecord"><i class="ti ti-plus"></i> Nuevo</button>
  `;

  $('#entitySearch').addEventListener('input', debounce((e) => {
    currentSearch = e.target.value.toLowerCase();
    renderTableOnly(entityKey);
  }));
  $('#btnNewRecord').addEventListener('click', () => openRecordModal(entityKey, null));

  $('#adminContent').innerHTML = `
    <div class="panel-card">
      <div class="panel-header">
        <h2><i class="ti ${cfg.icon}"></i> ${cfg.label}</h2>
        <span class="panel-header-meta" id="panelMeta"></span>
      </div>
      <div class="table-wrap" id="tableWrap"></div>
    </div>
  `;
  renderTableOnly(entityKey);
}

function renderTableOnly(entityKey) {
  const cfg = ENTITIES[entityKey];
  let rows = DB[entityKey];
  if (currentSearch) {
    rows = rows.filter(r => rowSearchText(cfg, r).includes(currentSearch));
  }
  $('#panelMeta').textContent = currentSearch ? `${rows.length} resultado(s)` : '';

  if (!rows.length) {
    $('#tableWrap').innerHTML = `
      <div class="empty-state">
        <i class="ti ti-inbox"></i>
        <p>${currentSearch ? 'No se encontraron resultados para tu búsqueda.' : `Todavía no hay ${cfg.label.toLowerCase()} registrados.`}</p>
      </div>`;
    return;
  }

  const cols = cfg.columns;
  let html = `<table class="data-table"><thead><tr>`;
  cols.forEach(c => { html += `<th>${escapeHTML(columnLabel(cfg, c))}</th>`; });
  html += `<th style="text-align:right;">Acciones</th></tr></thead><tbody>`;

  rows.forEach(row => {
    html += `<tr>`;
    cols.forEach(c => { html += `<td>${cellValue(entityKey, cfg, row, c)}</td>`; });
    const viewBtn = entityKey === 'ventas'
      ? `<button class="icon-btn icon-btn--view" title="Ver detalle de la venta" data-viewventa="${row.id_venta}"><i class="ti ti-list-details"></i></button>`
      : '';
    html += `
      <td>
        <div class="row-actions">
          ${viewBtn}
          <button class="icon-btn icon-btn--edit" title="Editar" data-edit="${row[cfg.pk]}"><i class="ti ti-pencil"></i></button>
          <button class="icon-btn icon-btn--del" title="Eliminar" data-del="${row[cfg.pk]}"><i class="ti ti-trash"></i></button>
        </div>
      </td>`;
    html += `</tr>`;
  });
  html += `</tbody></table>`;
  $('#tableWrap').innerHTML = html;

  $$('#tableWrap [data-edit]').forEach(btn => btn.addEventListener('click', () => openRecordModal(entityKey, btn.dataset.edit)));
  $$('#tableWrap [data-del]').forEach(btn => btn.addEventListener('click', () => confirmDelete(entityKey, btn.dataset.del)));
  $$('#tableWrap [data-viewventa]').forEach(btn => btn.addEventListener('click', () => openVentaDetailModal(Number(btn.dataset.viewventa))));
}

/* ════════════════════════════════════════════════════
   9. MODAL: FORMULARIO GENÉRICO
════════════════════════════════════════════════════ */
function fieldInputHTML(field, value, entityKeyForId) {
  const id = `f_${entityKeyForId}_${field.key}`;
  const req = field.required && !field.requiredOnCreateOnly ? 'required' : '';
  const val = value === null || value === undefined ? '' : value;

  if (field.type === 'textarea') {
    return `<textarea class="form-textarea" id="${id}" name="${field.key}" ${req} placeholder="${escapeHTML(field.placeholder || '')}" rows="3">${escapeHTML(val)}</textarea>`;
  }
  if (field.type === 'select') {
    const opts = field.options.map(o => `<option value="${o}" ${String(val) === String(o) ? 'selected' : ''}>${o}</option>`).join('');
    return `<select class="form-input form-select" id="${id}" name="${field.key}" ${req}>${opts}</select>`;
  }
  if (field.type === 'fk') {
    return `<select class="form-input form-select" id="${id}" name="${field.key}" ${req}>${fkOptionsHTML(field.fk, val, !!field.nullable, field.fkFilter)}</select>`;
  }
  if (field.type === 'fk-hotel') {
    const hoteles = DB.catalogo_items.filter(i => i.tipo_item === 'HOTEL');
    let opts = field.nullable ? `<option value="">— Ninguno —</option>` : '';
    hoteles.forEach(h => { opts += `<option value="${h.id_item}" ${String(val) === String(h.id_item) ? 'selected' : ''}>#${h.id_item} — ${escapeHTML(h.nombre_item)}</option>`; });
    return `<select class="form-input form-select" id="${id}" name="${field.key}">${opts}</select>`;
  }
  if (field.type === 'password') {
    return `<input class="form-input" type="password" id="${id}" name="${field.key}" placeholder="${field.requiredOnCreateOnly ? '••••••••' : ''}" autocomplete="new-password">`;
  }
  if (field.type === 'number') {
    const min = field.min !== undefined ? `min="${field.min}"` : '';
    const max = field.max !== undefined ? `max="${field.max}"` : '';
    const step = field.step ? `step="${field.step}"` : 'step="1"';
    const ro = field.readonly ? 'readonly tabindex="-1"' : '';
    return `<input class="form-input${field.readonly ? ' form-input--readonly' : ''}" type="number" id="${id}" name="${field.key}" value="${escapeHTML(val)}" ${min} ${max} ${step} ${req} ${ro}>`;
  }
  if (field.type === 'date') {
    return `<input class="form-input" type="date" id="${id}" name="${field.key}" value="${escapeHTML(val)}" ${req}>`;
  }
  return `<input class="form-input" type="${field.type === 'email' ? 'email' : 'text'}" id="${id}" name="${field.key}" value="${escapeHTML(val)}" placeholder="${escapeHTML(field.placeholder || '')}" ${req}>`;
}

function fieldGroupHTML(field, value, entityKeyForId) {
  const id = `f_${entityKeyForId}_${field.key}`;
  return `
    <div class="form-group ${field.full ? 'full' : ''}">
      <label class="form-label" for="${id}">${escapeHTML(field.label)} ${field.required && !field.requiredOnCreateOnly ? '<span class="form-required">*</span>' : ''}</label>
      ${fieldInputHTML(field, value, entityKeyForId)}
      ${field.hint ? `<div class="form-hint">${escapeHTML(field.hint)}</div>` : ''}
    </div>`;
}

function renderCatalogoFormFields(record, tipoSel) {
  // Campos base
  const cfg = ENTITIES.catalogo_items;
  let html = cfg.fields.map(f => fieldGroupHTML(f, record ? record[f.key] : f.default, 'catalogo_items')).join('');

  // Bloques condicionales por tipo (todos se renderizan, se ocultan con CSS/JS)
  Object.entries(CATALOG_SUBTYPES).forEach(([tipo, subFields]) => {
    const isActive = tipoSel === tipo;
    html += `<div class="type-group ${isActive ? '' : 'admin-hidden'}" data-type-group="${tipo}">`;
    html += `<div class="form-section-title"><i class="ti ti-adjustments"></i> Datos específicos — ${tipo}</div>`;
    subFields.forEach(f => {
      html += fieldGroupHTML(f, record ? record[f.key] : undefined, 'catalogo_items');
    });
    html += `</div>`;
  });
  return html;
}

function bindCatalogoTypeToggle() {
  const select = $('#f_catalogo_items_tipo_item');
  if (!select) return;
  select.addEventListener('change', () => {
    $$('.type-group', $('#recordForm')).forEach(g => {
      g.classList.toggle('admin-hidden', g.dataset.typeGroup !== select.value);
    });
  });
}

let editingContext = null; // { entityKey, id }

function openRecordModal(entityKey, id) {
  const cfg = ENTITIES[entityKey];
  const record = id ? getRecord(entityKey, id) : null;
  editingContext = { entityKey, id };

  const title = record ? `Editar ${cfg.labelSingular.toLowerCase()} #${id}` : `Nuevo ${cfg.labelSingular.toLowerCase()}`;
  $('#modalTitle').innerHTML = `<i class="ti ${cfg.icon}"></i> ${escapeHTML(title)}`;

  let bodyHTML = '';

  if (entityKey === 'usuarios' && !record) {
    bodyHTML += `<div class="modal-alert"><i class="ti ti-info-circle"></i> La contraseña se guarda solo en este navegador (demo). En producción debe cifrarse en el servidor.</div>`;
  }
  if (entityKey === 'cotizaciones') {
    bodyHTML += `<div class="modal-alert"><i class="ti ti-info-circle"></i> Subtotal / impuesto / total se recalculan automáticamente cuando agregas o editas servicios desde el detalle de la venta. El descuento y el % de impuesto sí puedes ajustarlos aquí.</div>`;
  }
  if (entityKey === 'ventas' && !record) {
    bodyHTML += `<div class="modal-alert"><i class="ti ti-info-circle"></i> Al guardar, se abrirá el detalle de esta venta para que agregues los servicios incluidos y registres los abonos.</div>`;
  }

  bodyHTML += `<div class="form-grid">`;
  if (cfg.isCatalog) {
    const tipoActual = record ? record.tipo_item : (cfg.fields.find(f => f.key === 'tipo_item').default);
    bodyHTML += renderCatalogoFormFields(record, tipoActual);
  } else {
    bodyHTML += cfg.fields.map(f => fieldGroupHTML(f, record ? record[f.key] : f.default, entityKey)).join('');
  }
  bodyHTML += `</div>`;

  $('#modalBody').innerHTML = bodyHTML;
  $('#modalBox').classList.remove('modal-box--sm');
  $('#recordForm').dataset.entity = entityKey;

  if (cfg.isCatalog) bindCatalogoTypeToggle();

  // Footer estándar de formulario (guardar / cancelar)
  $('#modalFooter').innerHTML = `
    <button type="button" class="btn-cancel" id="btnCancelForm">Cancelar</button>
    <button type="submit" form="recordForm" class="btn-primary" style="padding:.6rem 1.3rem;"><i class="ti ti-device-floppy"></i> Guardar</button>
  `;
  $('#btnCancelForm').addEventListener('click', closeModal);

  showModal();
}

function collectFormData(entityKey) {
  const cfg = ENTITIES[entityKey];
  const data = {};
  const allFields = cfg.isCatalog
    ? cfg.fields.concat(CATALOG_SUBTYPES[$('#f_catalogo_items_tipo_item').value] || [])
    : cfg.fields;

  allFields.forEach(f => {
    const el = document.getElementById(`f_${entityKey}_${f.key}`);
    if (!el) return;
    let val = el.value;
    if (f.type === 'number') val = val === '' ? null : Number(val);
    if (f.type === 'fk' || f.type === 'fk-hotel') val = val === '' ? null : Number(val);
    if (f.type === 'password' && val === '') val = undefined; // no cambiar
    data[f.key] = val;
  });
  return data;
}

function validateRequired(entityKey, data, isCreate) {
  const cfg = ENTITIES[entityKey];
  const allFields = cfg.isCatalog
    ? cfg.fields.concat(CATALOG_SUBTYPES[data.tipo_item] || [])
    : cfg.fields;

  for (const f of allFields) {
    const needsIt = f.required && (isCreate || !f.requiredOnCreateOnly);
    const val = data[f.key];
    if (needsIt && (val === null || val === undefined || val === '')) {
      return `El campo "${f.label}" es obligatorio.`;
    }
  }
  return null;
}

function saveRecordFromForm(e) {
  e.preventDefault();
  const entityKey = editingContext.entityKey;
  const cfg = ENTITIES[entityKey];
  const isCreate = !editingContext.id;
  const data = collectFormData(entityKey);

  const err = validateRequired(entityKey, data, isCreate);
  if (err) { showToast(err, 'error'); return; }

  // Limpiar campos de subtipo no usados en catalogo_items
  if (cfg.isCatalog) {
    Object.entries(CATALOG_SUBTYPES).forEach(([tipo, subFields]) => {
      if (tipo !== data.tipo_item) subFields.forEach(f => { delete data[f.key]; });
    });
  }

  if (isCreate) {
    data[cfg.pk] = nextId(entityKey);
    if (entityKey === 'usuarios') data.fecha_registro_usuario = nowSQL();
    if (entityKey === 'ventas') data.fecha_venta = nowSQL();
    if (entityKey === 'catalogo_items') data.fecha_creacion_item = nowSQL();
    if (entityKey === 'abonos' && !data.fecha_abono) data.fecha_abono = todayISO();
    if (entityKey === 'detalles_ventas') data.fecha_agregado_detalle = nowSQL();
    if (data.contrasena_usuario === undefined) data.contrasena_usuario = '(sin definir)';
    DB[entityKey].push(data);
    showToast(`${cfg.labelSingular} creado correctamente.`, 'success');
  } else {
    const record = getRecord(entityKey, editingContext.id);
    if (data.contrasena_usuario === undefined) delete data.contrasena_usuario; // no tocar si vino vacío
    Object.assign(record, data);
    showToast(`${cfg.labelSingular} actualizado correctamente.`, 'success');
  }

  saveDB();
  const openVentaAfter = isCreate && entityKey === 'ventas' ? data.id_venta : null;
  closeModal();
  renderSidebar();
  if (currentSection === entityKey) renderTableOnly(entityKey);
  if (currentSection === 'dashboard') renderDashboard();
  if (openVentaAfter !== null) openVentaDetailModal(openVentaAfter);
}

/* ════════════════════════════════════════════════════
   10. ELIMINAR (con confirmación)
════════════════════════════════════════════════════ */
let deleteContext = null;

function confirmDelete(entityKey, id) {
  const cfg = ENTITIES[entityKey];
  const record = getRecord(entityKey, id);
  deleteContext = { entityKey, id };

  $('#modalTitle').innerHTML = `<i class="ti ti-alert-triangle" style="color:var(--red);"></i> Eliminar ${cfg.labelSingular.toLowerCase()}`;
  $('#modalBody').innerHTML = `
    <p class="confirm-text">
      ¿Seguro que deseas eliminar <b>${escapeHTML(cfg.labelSingular)} #${id}</b>
      ${record && record[cfg.displayField] ? ` — "${escapeHTML(record[cfg.displayField])}"` : ''}?
      Esta acción no se puede deshacer.
    </p>`;
  $('#modalBox').classList.add('modal-box--sm');

  const footer = $('#modalFooter');
  footer.innerHTML = `
    <button type="button" class="btn-cancel" id="btnCancelDelete">Cancelar</button>
    <button type="button" class="btn-danger" id="btnConfirmDelete"><i class="ti ti-trash"></i> Eliminar</button>
  `;
  $('#btnCancelDelete').addEventListener('click', closeModal);
  $('#btnConfirmDelete').addEventListener('click', executeDelete);

  showModal();
}

function executeDelete() {
  const { entityKey, id } = deleteContext;
  const cfg = ENTITIES[entityKey];
  DB[entityKey] = DB[entityKey].filter(r => String(r[cfg.pk]) !== String(id));
  saveDB();
  showToast(`${cfg.labelSingular} eliminado.`, 'success');
  closeModal();
  renderSidebar();
  if (currentSection === entityKey) renderTableOnly(entityKey);
  if (currentSection === 'dashboard') renderDashboard();
}

/* ════════════════════════════════════════════════════
   10.1 DETALLE DE VENTA (vista consolidada)
   Reemplaza la sección independiente "Detalles de cotización":
   desde aquí se ve y se gestiona TODO lo que lleva una venta
   (cotización, servicios incluidos, fechas de reserva y abonos).
════════════════════════════════════════════════════ */
let ventaDetailId = null;

function recalcCotizacion(idCotizacion) {
  const cot = getRecord('cotizaciones', idCotizacion);
  if (!cot) return;
  const detalles = DB.detalles_ventas.filter(d => d.id_cotizacion_detalle === idCotizacion);
  const subtotal = detalles.reduce((sum, d) => sum + (Number(d.cantidad_detalle) || 0) * (Number(d.precio_unitario_detalle) || 0) - (Number(d.descuento_detalle) || 0), 0);
  const descuentoCot = Number(cot.descuento_cotizacion) || 0;
  const pct = Number(cot.porcentaje_impuesto_cotizacion) || 0;
  const base = Math.max(subtotal - descuentoCot, 0);
  const impuesto = base * (pct / 100);
  cot.subtotal_cotizacion = Math.round(subtotal * 100) / 100;
  cot.impuesto_cotizacion = Math.round(impuesto * 100) / 100;
  cot.total_cotizacion = Math.round((base + impuesto) * 100) / 100;
}

function buildVentaDetailContext(idVenta) {
  const venta = getRecord('ventas', idVenta);
  if (!venta) return null;
  const cot = venta.id_cotizacion_venta ? getRecord('cotizaciones', venta.id_cotizacion_venta) : null;
  const destino = cot ? getRecord('destinos', cot.id_destino_principal_cotizacion) : null;
  const estadoVenta = getRecord('estados_ventas', venta.id_estado_venta);
  const metodoPago = getRecord('metodos_pagos', venta.id_metodo_pago_venta);
  const colegio = venta.id_colegio_venta ? getRecord('colegios', venta.id_colegio_venta) : null;
  const comprador = getRecord('usuarios', venta.id_usuario_venta);

  const detalles = cot ? DB.detalles_ventas.filter(d => d.id_cotizacion_detalle === cot.id_cotizacion) : [];
  const enriched = detalles.map(d => {
    const item = getRecord('catalogo_items', d.id_item_detalle);
    const reserva = DB.reservas.find(r => r.id_detalle_venta_reserva === d.id_detalle_venta);
    const subtotal = (Number(d.cantidad_detalle) || 0) * (Number(d.precio_unitario_detalle) || 0) - (Number(d.descuento_detalle) || 0);
    return Object.assign({}, d, { item, reserva, subtotal });
  });

  const abonos = DB.abonos.filter(a => a.id_venta_abono === venta.id_venta);
  const totalAbonado = abonos.reduce((s, a) => s + (Number(a.valor_abono) || 0), 0);
  const total = cot ? Number(cot.total_cotizacion) || 0 : 0;
  const saldo = Math.max(total - totalAbonado, 0);
  const pct = total > 0 ? Math.min(Math.round((totalAbonado / total) * 100), 100) : 0;

  return { venta, cot, destino, estadoVenta, metodoPago, colegio, comprador, detalles: enriched, abonos, totalAbonado, total, saldo, pct };
}

function ventaDetalleRowHTML(d) {
  return `
    <tr data-detalle-row="${d.id_detalle_venta}">
      <td>
        <span class="cell-strong">${escapeHTML(d.item ? d.item.nombre_item : '#' + d.id_item_detalle)}</span>
        ${d.item ? `<span class="badge badge--tipo-${d.item.tipo_item}" style="margin-left:6px;">${d.item.tipo_item}</span>` : ''}
        ${d.observaciones_detalle ? `<div class="cell-muted">${escapeHTML(d.observaciones_detalle)}</div>` : ''}
      </td>
      <td>${d.cantidad_detalle}</td>
      <td>${formatCOP(d.precio_unitario_detalle)}</td>
      <td>${formatCOP(d.descuento_detalle || 0)}</td>
      <td class="cell-strong">${formatCOP(d.subtotal)}</td>
      <td>${d.reserva ? formatDate(d.reserva.fecha_inicio_reserva) + ' – ' + formatDate(d.reserva.fecha_fin_reserva) : '<span class="cell-muted">—</span>'}</td>
      <td>
        <div class="row-actions">
          <button class="icon-btn icon-btn--edit" data-editdetalle="${d.id_detalle_venta}" title="Editar"><i class="ti ti-pencil"></i></button>
          <button class="icon-btn icon-btn--del" data-deldetalle="${d.id_detalle_venta}" title="Eliminar"><i class="ti ti-trash"></i></button>
        </div>
      </td>
    </tr>`;
}

function ventaDetalleEditRowHTML(d) {
  const items = DB.catalogo_items;
  return `
    <tr>
      <td colspan="7">
        <div class="vd-inline-form">
          <div class="form-group full">
            <label class="form-label">Servicio</label>
            <select class="form-input form-select" id="vde_item_${d.id_detalle_venta}">
              ${items.map(i => `<option value="${i.id_item}" ${i.id_item === d.id_item_detalle ? 'selected' : ''}>${escapeHTML(i.nombre_item)} (${i.tipo_item})</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Cantidad</label><input class="form-input" type="number" min="1" id="vde_cant_${d.id_detalle_venta}" value="${d.cantidad_detalle}"></div>
          <div class="form-group"><label class="form-label">Precio unitario (COP)</label><input class="form-input" type="number" step="0.01" id="vde_precio_${d.id_detalle_venta}" value="${d.precio_unitario_detalle}"></div>
          <div class="form-group"><label class="form-label">Descuento (COP)</label><input class="form-input" type="number" step="0.01" id="vde_desc_${d.id_detalle_venta}" value="${d.descuento_detalle || 0}"></div>
          <div class="form-group"><label class="form-label">Observaciones</label><input class="form-input" type="text" id="vde_obs_${d.id_detalle_venta}" value="${escapeHTML(d.observaciones_detalle || '')}"></div>
          <div class="vd-inline-actions">
            <button type="button" class="btn-cancel" data-canceleditdetalle="${d.id_detalle_venta}">Cancelar</button>
            <button type="button" class="btn-primary" style="padding:.5rem 1rem;" data-saveeditdetalle="${d.id_detalle_venta}"><i class="ti ti-device-floppy"></i> Guardar</button>
          </div>
        </div>
      </td>
    </tr>`;
}

function addDetalleFormHTML() {
  const items = DB.catalogo_items;
  const first = items[0];
  return `
    <div class="vd-inline-form">
      <div class="form-group full">
        <label class="form-label">Servicio</label>
        <select class="form-input form-select" id="vdn_item">
          ${items.map(i => `<option value="${i.id_item}" data-precio="${i.precio_base_item}">${escapeHTML(i.nombre_item)} (${i.tipo_item}) — ${formatCOP(i.precio_base_item)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label class="form-label">Cantidad</label><input class="form-input" type="number" min="1" id="vdn_cant" value="1"></div>
      <div class="form-group"><label class="form-label">Precio unitario (COP)</label><input class="form-input" type="number" step="0.01" id="vdn_precio" value="${first ? first.precio_base_item : 0}"></div>
      <div class="form-group"><label class="form-label">Descuento (COP)</label><input class="form-input" type="number" step="0.01" id="vdn_desc" value="0"></div>
      <div class="form-group"><label class="form-label">Observaciones</label><input class="form-input" type="text" id="vdn_obs" placeholder="Opcional"></div>
      <div class="vd-inline-actions">
        <button type="button" class="btn-cancel" id="btnCancelAddDetalle">Cancelar</button>
        <button type="button" class="btn-primary" style="padding:.5rem 1rem;" id="btnSaveAddDetalle"><i class="ti ti-plus"></i> Agregar</button>
      </div>
    </div>`;
}

function ventaAbonoRowHTML(a) {
  const u = getRecord('usuarios', a.id_usuario_abono);
  return `
    <tr>
      <td>${formatDate(a.fecha_abono)}</td>
      <td class="cell-strong">${formatCOP(a.valor_abono)}</td>
      <td>${escapeHTML(u ? u.nombres_usuario : '—')}</td>
      <td><div class="row-actions"><button class="icon-btn icon-btn--del" data-delabono="${a.id_abono}" title="Eliminar"><i class="ti ti-trash"></i></button></div></td>
    </tr>`;
}

function addAbonoFormHTML(defaultUserId) {
  return `
    <div class="vd-inline-form">
      <div class="form-group"><label class="form-label">Fecha</label><input class="form-input" type="date" id="vda_fecha" value="${todayISO()}"></div>
      <div class="form-group"><label class="form-label">Valor (COP)</label><input class="form-input" type="number" step="0.01" min="0" id="vda_valor" placeholder="0"></div>
      <div class="form-group full">
        <label class="form-label">Usuario que abona</label>
        <select class="form-input form-select" id="vda_usuario">
          ${DB.usuarios.map(u => `<option value="${u.id_usuario}" ${u.id_usuario === defaultUserId ? 'selected' : ''}>${escapeHTML(u.nombres_usuario)}</option>`).join('')}
        </select>
      </div>
      <div class="vd-inline-actions">
        <button type="button" class="btn-cancel" id="btnCancelAddAbono">Cancelar</button>
        <button type="button" class="btn-primary" style="padding:.5rem 1rem;" id="btnSaveAddAbono"><i class="ti ti-plus"></i> Registrar</button>
      </div>
    </div>`;
}

function ventaDetailHTML(ctx) {
  const { venta, cot, destino, estadoVenta, metodoPago, colegio, comprador, detalles, abonos, totalAbonado, total, saldo, pct } = ctx;

  return `
    <div class="vd-grid">
      <div class="vd-block">
        <div class="vd-block-title">Datos de la venta</div>
        <div class="vd-kv"><span>N.º de venta</span><b>#${venta.id_venta}</b></div>
        <div class="vd-kv"><span>Fecha</span><b>${formatDateTime(venta.fecha_venta)}</b></div>
        <div class="vd-kv"><span>Comprador</span><b>${escapeHTML(comprador ? comprador.nombres_usuario : '—')}</b></div>
        <div class="vd-kv"><span>Método de pago</span><b>${escapeHTML(metodoPago ? metodoPago.nombre_metodo : '—')}</b></div>
        <div class="vd-kv"><span>Estado</span><b><span class="badge badge--${(estadoVenta ? estadoVenta.descripcion_estado : '').toLowerCase()}">${escapeHTML(estadoVenta ? estadoVenta.descripcion_estado : '—')}</span></b></div>
        ${colegio ? `<div class="vd-kv"><span>Colegio</span><b>${escapeHTML(colegio.nombre_colegio)}</b></div>` : ''}
      </div>
      <div class="vd-block">
        <div class="vd-block-title">Cotización asociada</div>
        ${cot ? `
          <div class="vd-kv"><span>N.º de cotización</span><b>#${cot.id_cotizacion}</b></div>
          <div class="vd-kv"><span>Destino</span><b>${escapeHTML(destino ? destino.nombre_destino : '—')}</b></div>
          <div class="vd-kv"><span>Estado cotización</span><b><span class="badge badge--${cot.estado_cotizacion}">${cot.estado_cotizacion}</span></b></div>
          <div class="vd-kv"><span>Subtotal</span><b>${formatCOP(cot.subtotal_cotizacion)}</b></div>
          <div class="vd-kv"><span>Descuento</span><b>${formatCOP(cot.descuento_cotizacion)}</b></div>
          <div class="vd-kv"><span>Impuesto (${cot.porcentaje_impuesto_cotizacion}%)</span><b>${formatCOP(cot.impuesto_cotizacion)}</b></div>
          <div class="vd-kv vd-kv--total"><span>Total</span><b>${formatCOP(cot.total_cotizacion)}</b></div>
        ` : `<p class="cell-muted">Esta venta no tiene una cotización asociada.</p>`}
      </div>
    </div>

    <div class="vd-payment">
      <div class="mv-progress-labels" style="margin-bottom:6px;">
        <span>Abonado: <strong style="color:var(--blue-dark);">${formatCOP(totalAbonado)}</strong></span>
        <span>Total: <strong style="color:var(--blue-dark);">${formatCOP(total)}</strong></span>
      </div>
      <div class="mv-progress-bar"><div class="mv-progress-fill" style="width:${pct}%;"></div></div>
      <div class="mv-progress-labels" style="margin-top:6px;">
        <span>${pct}% pagado</span>
        <span>Saldo pendiente: <strong style="color:${saldo > 0 ? 'var(--red)' : 'var(--green,#2e7d32)'};">${formatCOP(saldo)}</strong></span>
      </div>
    </div>

    <div class="vd-section-head">
      <h4><i class="ti ti-list-details"></i> Servicios incluidos en la venta</h4>
      <button type="button" class="btn-new" id="btnToggleAddDetalle" style="padding:.4rem .8rem;font-size:.74rem;" ${cot ? '' : 'disabled title="Esta venta no tiene cotización asociada"'}><i class="ti ti-plus"></i> Agregar servicio</button>
    </div>
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>Servicio</th><th>Cant.</th><th>Precio unit.</th><th>Descuento</th><th>Subtotal</th><th>Fechas</th><th style="text-align:right;">Acciones</th></tr></thead>
        <tbody id="vdDetallesBody">
          ${detalles.length ? detalles.map(ventaDetalleRowHTML).join('') : `<tr><td colspan="7" class="cell-muted" style="text-align:center;padding:1.2rem;">Sin servicios agregados todavía.</td></tr>`}
        </tbody>
      </table>
    </div>
    <div id="vdAddDetalleForm" class="admin-hidden"></div>

    <div class="vd-section-head" style="margin-top:1.6rem;">
      <h4><i class="ti ti-cash"></i> Abonos registrados</h4>
      <button type="button" class="btn-new" id="btnToggleAddAbono" style="padding:.4rem .8rem;font-size:.74rem;"><i class="ti ti-plus"></i> Registrar abono</button>
    </div>
    <div class="table-wrap">
      <table class="data-table">
        <thead><tr><th>Fecha</th><th>Valor</th><th>Usuario</th><th style="text-align:right;">Acciones</th></tr></thead>
        <tbody id="vdAbonosBody">
          ${abonos.length ? abonos.map(ventaAbonoRowHTML).join('') : `<tr><td colspan="4" class="cell-muted" style="text-align:center;padding:1.2rem;">Sin abonos registrados todavía.</td></tr>`}
        </tbody>
      </table>
    </div>
    <div id="vdAddAbonoForm" class="admin-hidden"></div>
  `;
}

function openVentaDetailModal(idVenta) {
  const ctx = buildVentaDetailContext(idVenta);
  if (!ctx) { showToast('No se encontró la venta.', 'error'); return; }
  ventaDetailId = idVenta;

  $('#modalTitle').innerHTML = `<i class="ti ti-receipt"></i> Detalle de la venta #${idVenta}`;
  $('#modalBody').innerHTML = ventaDetailHTML(ctx);
  $('#modalBox').classList.add('modal-box--lg');
  $('#modalBox').classList.remove('modal-box--sm');
  $('#modalFooter').innerHTML = `<button type="button" class="btn-cancel" id="btnCloseVentaDetail">Cerrar</button>`;
  $('#btnCloseVentaDetail').addEventListener('click', closeModal);

  bindVentaDetailEvents(ctx);
  showModal();
}

function refreshVentaDetailModal() {
  if (ventaDetailId === null) return;
  const ctx = buildVentaDetailContext(ventaDetailId);
  if (!ctx) { closeModal(); return; }
  $('#modalBody').innerHTML = ventaDetailHTML(ctx);
  bindVentaDetailEvents(ctx);
}

function bindVentaDetailEvents(ctx) {
  const btnToggleAddDetalle = $('#btnToggleAddDetalle');
  if (btnToggleAddDetalle && ctx.cot) {
    btnToggleAddDetalle.addEventListener('click', () => {
      const box = $('#vdAddDetalleForm');
      box.innerHTML = addDetalleFormHTML();
      box.classList.remove('admin-hidden');
      $('#btnCancelAddDetalle').addEventListener('click', () => box.classList.add('admin-hidden'));
      $('#vdn_item').addEventListener('change', (e) => {
        $('#vdn_precio').value = e.target.selectedOptions[0].dataset.precio;
      });
      $('#btnSaveAddDetalle').addEventListener('click', () => {
        const nuevo = {
          id_detalle_venta: nextId('detalles_ventas'),
          id_cotizacion_detalle: ctx.cot.id_cotizacion,
          id_item_detalle: Number($('#vdn_item').value),
          cantidad_detalle: Number($('#vdn_cant').value) || 1,
          precio_unitario_detalle: Number($('#vdn_precio').value) || 0,
          descuento_detalle: Number($('#vdn_desc').value) || 0,
          observaciones_detalle: $('#vdn_obs').value.trim(),
          fecha_agregado_detalle: nowSQL()
        };
        DB.detalles_ventas.push(nuevo);
        recalcCotizacion(ctx.cot.id_cotizacion);
        saveDB();
        showToast('Servicio agregado a la venta.', 'success');
        refreshVentaDetailModal();
        renderSidebar();
        if (currentSection === 'ventas') renderTableOnly('ventas');
      });
    });
  }

  $$('[data-editdetalle]').forEach(btn => btn.addEventListener('click', () => {
    const id = Number(btn.dataset.editdetalle);
    const row = document.querySelector(`tr[data-detalle-row="${id}"]`);
    const d = getRecord('detalles_ventas', id);
    row.outerHTML = ventaDetalleEditRowHTML(d);
    $(`[data-canceleditdetalle="${id}"]`).addEventListener('click', () => refreshVentaDetailModal());
    $(`[data-saveeditdetalle="${id}"]`).addEventListener('click', () => {
      d.id_item_detalle = Number($(`#vde_item_${id}`).value);
      d.cantidad_detalle = Number($(`#vde_cant_${id}`).value) || 1;
      d.precio_unitario_detalle = Number($(`#vde_precio_${id}`).value) || 0;
      d.descuento_detalle = Number($(`#vde_desc_${id}`).value) || 0;
      d.observaciones_detalle = $(`#vde_obs_${id}`).value.trim();
      if (ctx.cot) recalcCotizacion(ctx.cot.id_cotizacion);
      saveDB();
      showToast('Servicio actualizado.', 'success');
      refreshVentaDetailModal();
      if (currentSection === 'ventas') renderTableOnly('ventas');
    });
  }));

  $$('[data-deldetalle]').forEach(btn => btn.addEventListener('click', () => {
    const id = Number(btn.dataset.deldetalle);
    if (!confirm('¿Eliminar este servicio de la venta? También se quitará su reserva asociada, si tiene.')) return;
    DB.detalles_ventas = DB.detalles_ventas.filter(d => d.id_detalle_venta !== id);
    DB.reservas = DB.reservas.filter(r => r.id_detalle_venta_reserva !== id);
    if (ctx.cot) recalcCotizacion(ctx.cot.id_cotizacion);
    saveDB();
    showToast('Servicio eliminado de la venta.', 'success');
    refreshVentaDetailModal();
    renderSidebar();
    if (currentSection === 'ventas') renderTableOnly('ventas');
  }));

  const btnToggleAddAbono = $('#btnToggleAddAbono');
  if (btnToggleAddAbono) {
    btnToggleAddAbono.addEventListener('click', () => {
      const box = $('#vdAddAbonoForm');
      box.innerHTML = addAbonoFormHTML(ctx.venta.id_usuario_venta);
      box.classList.remove('admin-hidden');
      $('#btnCancelAddAbono').addEventListener('click', () => box.classList.add('admin-hidden'));
      $('#btnSaveAddAbono').addEventListener('click', () => {
        const valor = Number($('#vda_valor').value);
        if (!valor || valor <= 0) { showToast('Ingresa un valor de abono válido.', 'error'); return; }
        const nuevo = {
          id_abono: nextId('abonos'),
          fecha_abono: $('#vda_fecha').value || todayISO(),
          valor_abono: valor,
          id_usuario_abono: Number($('#vda_usuario').value),
          id_venta_abono: ctx.venta.id_venta
        };
        DB.abonos.push(nuevo);
        saveDB();
        showToast('Abono registrado.', 'success');
        refreshVentaDetailModal();
        renderSidebar();
      });
    });
  }

  $$('[data-delabono]').forEach(btn => btn.addEventListener('click', () => {
    const id = Number(btn.dataset.delabono);
    if (!confirm('¿Eliminar este abono?')) return;
    DB.abonos = DB.abonos.filter(a => a.id_abono !== id);
    saveDB();
    showToast('Abono eliminado.', 'success');
    refreshVentaDetailModal();
    renderSidebar();
  }));
}

/* ════════════════════════════════════════════════════
   11. MODAL — helpers genéricos abrir/cerrar
════════════════════════════════════════════════════ */
function showModal() {
  $('#modalOverlay').classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  $('#modalOverlay').classList.remove('show');
  document.body.style.overflow = '';
  $('#modalBox').classList.remove('modal-box--lg');
  editingContext = null;
  deleteContext = null;
  ventaDetailId = null;
}

/* ════════════════════════════════════════════════════
   12. TOAST
════════════════════════════════════════════════════ */
let toastTimer = null;
function showToast(msg, type = 'info') {
  const toast = $('#adminToast');
  toast.className = 'admin-toast show' + (type === 'error' ? ' error' : type === 'success' ? ' success' : '');
  toast.innerHTML = `<i class="ti ${type === 'error' ? 'ti-alert-circle' : type === 'success' ? 'ti-circle-check' : 'ti-info-circle'}"></i> ${escapeHTML(msg)}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
}

/* ════════════════════════════════════════════════════
   13. LOGIN (demo de acceso — solo front-end)
   Usa la sesión COMPARTIDA de todo el sitio (js/cpc-seed.js),
   la misma que llenan login.html e index.html. Así, si ya
   iniciaste sesión como administrador desde login.html, este
   panel te reconoce automáticamente sin pedir la clave otra vez.
════════════════════════════════════════════════════ */
function tryLogin(correo, clave) {
  const result = CPC.login(DB, correo, clave);
  if (!result.ok) return result;
  if (result.role !== 'admin') return { ok: false, msg: 'Esta cuenta no tiene rol de Administrador. Inicia sesión con una cuenta de administrador.' };
  return result;
}

function initLogin() {
  const session = CPC.getSession();
  if (session) {
    const user = getRecord('usuarios', session.id_usuario);
    if (user && CPC.determineRole(user) === 'admin') {
      enterAdmin(user);
      return;
    }
  }

  $('#loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const correo = $('#loginEmail').value.trim();
    const clave = $('#loginPass').value;
    const result = tryLogin(correo, clave);
    const errBox = $('#loginError');
    if (!result.ok) {
      errBox.textContent = result.msg;
      errBox.classList.add('show');
      return;
    }
    errBox.classList.remove('show');
    CPC.setSession(result.user.id_usuario);
    enterAdmin(result.user);
  });
}

function enterAdmin(user) {
  $('#loginGate').classList.add('admin-hidden');
  $('#adminShell').classList.remove('admin-hidden');
  $('#sidebarUserName').textContent = user.nombres_usuario;
  $('#sidebarUserRole').textContent = getFkLabel('roles', user.id_rol_usuario) || 'Administrador';
  $('#sidebarUserAvatar').textContent = user.nombres_usuario.trim().charAt(0).toUpperCase();
  renderSidebar();
  renderDashboard();
}

function logout() {
  CPC.clearSession();
  window.location.href = 'index.html';
}

/* ════════════════════════════════════════════════════
   14. SIDEBAR MÓVIL
════════════════════════════════════════════════════ */
function openSidebarMobile() {
  $('#adminSidebar').classList.add('open');
  $('#sidebarScrim').classList.add('show');
}
function closeSidebarMobile() {
  $('#adminSidebar').classList.remove('open');
  $('#sidebarScrim').classList.remove('show');
}

/* ════════════════════════════════════════════════════
   15. INICIALIZACIÓN
════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', async () => {
  // Espera a que js/cpc-seed.js termine de leer los .json de /data antes
  // de pedir la primera copia de la "BD" (localStorage o datos de fábrica).
  try {
    await CPC.ready;
  } catch (e) {
    showToast('No se pudieron cargar los datos iniciales desde /data. Verifica que el sitio se esté sirviendo con un servidor local.', 'error');
  }
  DB = CPC.loadDB();

  initLogin();

  $('#recordForm').addEventListener('submit', saveRecordFromForm);
  $('#modalOverlay').addEventListener('click', (e) => { if (e.target.id === 'modalOverlay') closeModal(); });
  $('#modalCloseBtn').addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  $('#btnLogout').addEventListener('click', logout);
  $('#sidebarToggle').addEventListener('click', openSidebarMobile);
  $('#sidebarScrim').addEventListener('click', closeSidebarMobile);

  $('#btnResetData').addEventListener('click', async () => {
    if (confirm('¿Restablecer todos los datos del panel a los valores originales de los archivos JSON? Se perderán los cambios locales.')) {
      DB = await CPC.getSeedCopy();
      saveDB();
      showToast('Datos restablecidos a los valores originales.', 'success');
      renderSidebar();
      navigate(currentSection === 'dashboard' ? 'dashboard' : currentSection);
    }
  });
});