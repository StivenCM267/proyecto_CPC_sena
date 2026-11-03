/* ══════════════════════════════════════════════════════
   CPC TURISMO — main.js
   Utilidades globales compartidas por TODO el sitio.
   Cárgalo ANTES que script.js / catalogo.js / admin.js / mi-viaje.js
   (estos archivos ya no redefinen formatCOP, formatDate ni escapeHTML;
   usan las versiones de aquí).
══════════════════════════════════════════════════════ */

/**
 * Formatea un número como moneda colombiana (COP), sin decimales.
 * Ej: formatCOP(150000) -> "$150.000"
 */
function formatCOP(n) {
  n = Number(n) || 0;
  return '$' + Math.round(n).toLocaleString('es-CO');
}

/**
 * Formatea una fecha (string o Date) como "20 ago 2026".
 * Devuelve '—' si la fecha es vacía o inválida.
 */
function formatDate(d) {
  if (!d) return '—';
  const date = new Date(d);
  if (isNaN(date)) return d;
  return date.toLocaleDateString('es-CO', { year: 'numeric', month: 'short', day: '2-digit' });
}

/**
 * Escapa caracteres especiales de HTML para evitar inyección
 * al insertar texto dinámico con innerHTML.
 */
function escapeHTML(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}


/* ────────────────────────────────────────────────────
   Carrito en el header: enlaza a reservar.html y muestra cuántos
   servicios hay seleccionados (lee el carrito de localStorage).
──────────────────────────────────────────────────── */
(function initHeaderCart() {
  const KEY = 'cpc_cotizacion_v1';
  document.addEventListener('DOMContentLoaded', () => {
    const acciones = document.querySelector('.header-actions');
    if (!acciones || document.querySelector('.header-cart')) return;

    const a = document.createElement('a');
    a.className = 'header-cart';
    a.href = 'reservar.html';
    a.setAttribute('aria-label', 'Mi reserva');
    a.innerHTML = '<i class="ti ti-shopping-bag" aria-hidden="true"></i><span class="header-cart-count" hidden>0</span>';
    // Fuera de #headerAccountArea: cpc-account.js reescribe ese contenedor al cargar la sesión
    acciones.parentNode.insertBefore(a, acciones);

    const contador = a.querySelector('.header-cart-count');
    const pintar = () => {
      let n = 0;
      try { n = (JSON.parse(localStorage.getItem(KEY) || '{}').detalles || []).length; } catch (e) { /* carrito ilegible */ }
      contador.textContent = n;
      contador.hidden = n === 0;
      a.setAttribute('aria-label', n ? `Mi reserva (${n} ${n === 1 ? 'servicio' : 'servicios'})` : 'Mi reserva');
    };
    pintar();
    document.addEventListener('cpc:cart', pintar);
    window.addEventListener('storage', pintar);   // otra pestaña modificó el carrito
  });
})();
