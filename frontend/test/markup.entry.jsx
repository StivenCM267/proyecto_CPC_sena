// Renderiza las pantallas convertidas a React y devuelve su marcado normalizado.
// Lo usa markup.test.js para comprobar que clases, estructura y textos (de los que
// dependen los estilos) no cambian. Los hashes salen de comparar, caso por caso,
// con el HTML que producían las plantillas originales antes de la conversión.
import { renderToStaticMarkup as R } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { JSDOM } from "jsdom";
import { createSimulation } from "../src/services/simulation";
import { ENTITIES, CATALOG_SUBTYPES } from "../src/data/adminSchema";
import { adminModel } from "../src/utils/adminModel";
import { accountModel, tripModel } from "../src/utils/portalModel";
import { planModel } from "../src/utils/planModel";
import { SchoolStats, ProfileCard, TripSummary, TripServices, TripTickets } from "../src/components/portal/TripPanels";
import ProfilePanel from "../src/components/portal/ProfilePanel";
import SecurityPanel from "../src/components/portal/SecurityPanel";
import HistoryPanel from "../src/components/portal/HistoryPanel";
import AdminDashboard from "../src/components/admin/AdminDashboard";
import DataTable from "../src/components/admin/DataTable";
import RecordForm from "../src/components/admin/RecordForm";
import SaleDetail from "../src/components/admin/SaleDetail";
import PlanGallery from "../src/components/plan/PlanGallery";
import PlanDetail from "../src/components/plan/PlanDetail";
import BookingCard from "../src/components/plan/BookingCard";
const TODAY = "2026-11-15";
const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const USERS = {
  camila: { id: 11, name: "Camila Andrea Restrepo", email: "camila.restrepo@example.com", phone: "3001112233", role: "estudiante", profile: {} },
  mariana: { id: 13, name: "Mariana Isabel Cárdenas", email: "mariana.cardenas@example.com", phone: "", role: "cliente", profile: {} },
  diego: { id: 14, name: "Diego Alejandro Peña", email: "diego.pena@example.com", phone: "", role: "admin", profile: {} },
};
// Quita lo que no afecta al aspecto (ids, data-*, vacíos) y deja una cadena comparable.
function normalize(html) {
  const doc = new JSDOM(`<body><div id="r">${html}</div></body>`).window.document;
  doc.querySelectorAll("link[rel=preload], div.admin-hidden:empty").forEach((e) => e.remove());
  const walk = (n) => {
    if (n.nodeType === 3) return n.textContent.replace(/\s+/g, " ").trim();
    if (n.nodeType !== 1) return "";
    const attrs = [...n.attributes]
      .filter((a) => a.name !== "id" && (!a.name.startsWith("data-") || a.name === "data-level"))
      .filter((a) => !(a.name === "value" && a.value === "") && !(a.name === "class" && !a.value.trim()))
      .filter((a) => !(a.name === "selected" && n.tagName === "OPTION" && n.value === ""))
      .map((a) => `${a.name}="${a.name === "style" ? a.value.replace(/\s+|;$/g, "") : a.value}"`)
      .sort()
      .join(" ");
    return `<${n.tagName.toLowerCase()} ${attrs}>${[...n.childNodes].map(walk).filter(Boolean).join("|")}</>`;
  };
  return [...doc.getElementById("r").childNodes].map(walk).filter(Boolean).join("|");
}
const page = (el) => R(<MemoryRouter>{el}</MemoryRouter>);
export async function snapshot() {
  const sim = createSimulation(memory()), out = {};
  const add = (name, html) => (out[name] = normalize(html));
  const as = async (who, path) => (sim.syncUser(USERS[who]), sim.request(path, {}));
  // Portales (cliente y estudiante)
  for (const who of ["camila", "mariana"]) {
    const db = await as(who, "/portal/model"), profile = db.usuarios.find((u) => u.id_usuario === USERS[who].id);
    const trip = tripModel(db, profile, TODAY), acc = accountModel(db, profile);
    add(`${who}/estudiante/portada`, R(<SchoolStats trip={trip} />));
    add(`${who}/estudiante/perfil`, R(<ProfileCard user={profile} trip={trip} />));
    add(`${who}/estudiante/resumen`, page(<TripSummary trip={trip} />));
    add(`${who}/estudiante/servicios`, R(<TripServices db={db} trip={trip} />));
    add(`${who}/estudiante/boletas`, R(<TripTickets user={profile} trip={trip} code="" onCode={() => {}} onAdd={() => {}} />));
    add(`${who}/cliente/perfil`, R(<ProfilePanel db={db} profile={profile} onSave={() => {}} />));
    add(`${who}/cliente/seguridad`, R(<SecurityPanel onChangePassword={() => {}} />));
    add(`${who}/cliente/historial`, page(<HistoryPanel db={db} cotizaciones={acc.cotizaciones} />));
  }
  // Panel de administración
  const DB = await as("diego", "/admin/model"), model = adminModel(DB);
  add("admin/panel-general", R(<AdminDashboard DB={DB} model={model} />));
  for (const [key, cfg] of Object.entries(ENTITIES)) {
    const rows = DB[key] || [];
    if (rows.length) add(`admin/${key}/tabla`, R(<table><DataTable section={key} rows={rows} model={model} onView={() => {}} onEdit={() => {}} onRemove={() => {}} /></table>));
    rows.forEach((r, i) => add(`admin/${key}/editar-${i}`, R(<RecordForm entityKey={key} row={r} type={r.tipo_item} model={model} />)));
    add(`admin/${key}/nuevo`, R(<RecordForm entityKey={key} row={null} type="PLAN" model={model} />));
  }
  for (const tipo of Object.keys(CATALOG_SUBTYPES)) add(`admin/catalogo_items/nuevo-${tipo}`, R(<RecordForm entityKey="catalogo_items" row={null} type={tipo} model={model} />));
  add("admin/detalle-venta", R(<SaleDetail DB={DB} model={model} saleId={1} actions={{}} />));
  // Página de un plan
  const catalog = await as("camila", "/catalog"), pm = planModel(catalog);
  for (const item of catalog.items.filter((i) => i.tipo_item === "PLAN")) {
    const plan = pm.getItem(item.id_item);
    const info = { model: pm, hotel: pm.hotelDe(plan), transporte: pm.transporteDe(plan), actividades: pm.actividadesDe(plan), itinerario: pm.itinerario(plan), incluye: pm.incluye(plan), noIncluye: pm.noIncluye(plan), photos: pm.galeria(plan) };
    add(`plan/${item.id_item}`, page(<><PlanGallery photos={info.photos} name={plan.nombre_item} onOpen={() => {}} /><PlanDetail plan={plan} info={info} active="resumen" onActive={() => {}} /><BookingCard plan={plan} cupos={pm.cupos(plan)} people={3} date="2026-12-01" onPeople={() => {}} onDate={() => {}} onReserve={() => {}} /></>));
  }
  return out;
}
