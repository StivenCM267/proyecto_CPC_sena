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
