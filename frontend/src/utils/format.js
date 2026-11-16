export const money = (value) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
export const asset = (path) =>
  path
    ? /^(https?:|data:|\/)/.test(path)
      ? path
      : "/" + path.replace(/^\.\//, "")
    : "/imagenes/excursion-opt.jpg";
export const lines = (text) =>
  (text || "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
export const units = {
  por_persona: "por persona",
  por_noche: "por noche",
  por_dia: "por día",
  unico: "por unidad",
};
export const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Formatos de la maqueta original (los mismos que usaban las plantillas HTML).
export const formatCOP = (n) =>
  "$" + Math.round(Number(n) || 0).toLocaleString("es-CO");
export const formatDate = (d) => {
  if (!d) return "—";
  const date = new Date(d);
  if (isNaN(date)) return d;
  return date.toLocaleDateString("es-CO", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
};
export const formatDateTime = (d) =>
  d
    ? new Date(String(d).replace(" ", "T")).toLocaleString("es-CO", {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
export const todayISO = () => new Date().toISOString().slice(0, 10);
