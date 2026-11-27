// Motor de cálculo de cotizaciones. Son funciones puras (no tocan la base de datos):
// reciben datos y devuelven cifras, así se pueden probar solas.
// Reglas: docs/REGLAS_DE_NEGOCIO.md (P2 a P6 y D3 a D4).
const { IVA } = require("../config/negocio");

// Dinero a 2 decimales (centavos). Se aplica en CADA paso para que las cifras sumen exacto.
const dinero = (valor) => Math.round(valor * 100) / 100;

// Reparte el descuento total entre las líneas en proporción a su valor.
// La última línea absorbe la diferencia de redondeo, así la suma siempre da el descuento exacto.
function repartirDescuento(totalesPorLinea, subtotal, descuento) {
  const partes = totalesPorLinea.map((t) => (subtotal ? dinero((descuento * t) / subtotal) : 0));
  if (partes.length) {
    const resto = partes.slice(0, -1).reduce((suma, p) => suma + p, 0);
    partes[partes.length - 1] = dinero(descuento - resto);
  }
  return partes;
}

// lineas: [{ precio, cantidad, ... }]   tasaDescuento: fracción (0.10 = 10 %)
function calcular(lineas, tasaDescuento = 0) {
  const conTotal = lineas.map((l) => ({ ...l, total: dinero(l.precio * l.cantidad) }));
  const subtotal = dinero(conTotal.reduce((suma, l) => suma + l.total, 0));
  const descuento = dinero(subtotal * tasaDescuento);
  const impuesto = dinero((subtotal - descuento) * IVA);
  const total = dinero(subtotal - descuento + impuesto);

  const descuentos = repartirDescuento(conTotal.map((l) => l.total), subtotal, descuento);

  return {
    lineas: conTotal.map((l, i) => ({ ...l, descuento: descuentos[i] })),
    subtotal,
    descuento,
    impuesto,
    total
  };
}

// Totales de una cotización YA armada (con precios y descuentos por línea congelados).
// Se usa al ajustar una venta: cada cotización conserva SU porcentaje de IVA (regla 4.15).
// lineas: [{ cantidad, precio, descuento }]   porcentajeIva: 5 = 5 %
function totalesDe(lineas, porcentajeIva) {
  const subtotal = dinero(lineas.reduce((suma, l) => suma + l.cantidad * l.precio, 0));
  const descuento = dinero(lineas.reduce((suma, l) => suma + (l.descuento || 0), 0));
  const impuesto = dinero((subtotal - descuento) * (porcentajeIva / 100));
  return { subtotal, descuento, impuesto, total: dinero(subtotal - descuento + impuesto) };
}

module.exports = { calcular, repartirDescuento, totalesDe, dinero };
