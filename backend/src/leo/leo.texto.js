// Utilidades de texto para Leo.

// Minúsculas, sin tildes ni signos: "¿Cuánto cuesta Guatapé?" -> "cuanto cuesta guatape"
const normalizar = (texto) =>
  String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// 1550000 -> "$1.550.000" (todo el dinero está en pesos colombianos, regla 14.4)
const pesos = (n) => "$" + Math.round(Number(n)).toLocaleString("es-CO");

// ¿El texto contiene alguna de estas palabras (o palabras que EMPIECEN así)?
// tiene("cuanto cuesta", "cost", "preci") -> true
const tiene = (texto, ...raices) => raices.some((r) => new RegExp(`\\b${r}`).test(texto));

module.exports = { normalizar, pesos, tiene };
