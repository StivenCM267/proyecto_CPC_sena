import { ENTITIES } from "../data/adminSchema";
import { subtotalOf } from "./adminModel";
// Filtros, orden y paginación del panel admin. Se generan solos a partir del
// esquema (ENTITIES): cada columna de tipo lista, llave foránea, fecha o valor
// en dinero obtiene su filtro, sin configurar nada por sección.
export const NONE = "__none__";
const MONEY = ["precio", "valor", "total", "subtotal", "descuento", "impuesto"];
const MAX_FK_OPTIONS = 150;
const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1).replace(/_/g, " ");
const isEmpty = (v) => v === null || v === undefined || v === "";

export function filterSpecs(section, db) {
  const cfg = ENTITIES[section];
  if (!cfg || !db) return [];
  const rows = db[section] || [],
    specs = [];
  for (const col of cfg.columns) {
    const f = cfg.fields.find((x) => x.key === col);
    if (col === cfg.pk) continue;
    if (f?.type === "select") {
      specs.push({
        col,
        kind: "select",
        label: f.label,
        options: f.options.map((o) => ({ value: String(o), label: cap(o) })),
      });
    } else if (f?.type === "fk") {
      const target = ENTITIES[f.fk],
        list = db[f.fk] || [];
      if (!target || list.length > MAX_FK_OPTIONS) continue;
      const options = list
        .map((r) => ({
          value: String(r[target.pk]),
          label: String(r[target.displayField] ?? "#" + r[target.pk]),
        }))
        .sort((a, b) => a.label.localeCompare(b.label, "es", { numeric: true }));
      if (rows.some((r) => isEmpty(r[col])))
        options.push({ value: NONE, label: "— Sin asignar —" });
      specs.push({ col, kind: "select", label: f.label.replace(/ \(.*\)$/, ""), options });
    } else if (col.startsWith("fecha_")) {
      specs.push({ col, kind: "date", label: f?.label || cap(col.replace("fecha_", "Fecha ")) });
    } else if (f?.type === "number" && MONEY.some((p) => col.startsWith(p))) {
      specs.push({ col, kind: "range", label: f.label });
    }
  }
  return specs;
}
// Día local (yyyy-mm-dd) de un valor de fecha, para comparar con <input type="date">.
function localDay(v) {
  if (isEmpty(v)) return "";
  const s = String(v);
  if (!s.includes("T")) return s.slice(0, 10);
  const d = new Date(s);
  if (isNaN(d)) return s.slice(0, 10);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function activeCount(filters) {
  return Object.values(filters).filter((v) => v !== "" && v != null).length;
}
export function applyFilters(rows, filters, specs) {
  return rows.filter((r) =>
    specs.every((s) => {
      if (s.kind === "select") {
        const v = filters[s.col];
        if (!v) return true;
        return v === NONE ? isEmpty(r[s.col]) : String(r[s.col]) === v;
      }
      if (s.kind === "date") {
        const from = filters[s.col + ":from"],
          to = filters[s.col + ":to"];
        if (!from && !to) return true;
        const d = localDay(r[s.col]);
        return Boolean(d) && (!from || d >= from) && (!to || d <= to);
      }
      const min = filters[s.col + ":min"],
        max = filters[s.col + ":max"];
      if (min === undefined && max === undefined) return true;
      if ((min ?? "") === "" && (max ?? "") === "") return true;
      const n = Number(r[s.col]);
      if (isNaN(n)) return false;
      return (min === "" || min == null || n >= Number(min)) && (max === "" || max == null || n <= Number(max));
    }),
  );
}
function sortValue(section, row, col, model) {
  if (col === "subtotal_calc") return subtotalOf(row);
  const cfg = ENTITIES[section],
    f = cfg.fields.find((x) => x.key === col);
  if (f?.type === "fk") return (model.fkLabel(f.fk, row[col]) || "").toLowerCase();
  if (col === "id_estado_venta") return (model.fkLabel("estados_ventas", row[col]) || "").toLowerCase();
  const raw = row[col];
  if (isEmpty(raw)) return "";
  if (typeof raw === "number") return raw;
  return String(raw).toLowerCase();
}
export function sortRows(rows, sort, section, model) {
  if (!sort?.col) return rows;
  const dir = sort.dir === "desc" ? -1 : 1;
  return [...rows].sort((a, b) => {
    const x = sortValue(section, a, sort.col, model),
      y = sortValue(section, b, sort.col, model);
    if (x === "" && y !== "") return 1; // los vacíos siempre al final
    if (y === "" && x !== "") return -1;
    if (typeof x === "number" && typeof y === "number") return (x - y) * dir;
    return String(x).localeCompare(String(y), "es", { numeric: true }) * dir;
  });
}
