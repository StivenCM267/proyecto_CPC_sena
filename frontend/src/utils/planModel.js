// Lectura del catálogo para la página de un plan: hotel, transporte,
// actividades, itinerario, galería, etc. Solo funciones puras, sin HTML.
const lines = (text) =>
  String(text || "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

// Los campos "ext_*" del catálogo se agrupan dentro de item.ext.
function withExt(item) {
  const base = {},
    ext = {};
  for (const key of Object.keys(item))
    key.startsWith("ext_")
      ? (ext[key.slice(4)] = item[key])
      : (base[key] = item[key]);
  return { ...base, ext };
}

export const IVA = 5; // % (igual a backend/src/config/negocio.js)
export const WHATSAPP_URL = "https://w.app/k0myt7";

export function planModel(data) {
  const items = data.items.map(withExt),
    destinos = data.destinations;
  const getItem = (id) => items.find((i) => i.id_item === Number(id));
  const getDestino = (id) => destinos.find((d) => d.id_destino === Number(id));
  const destinoNombre = (id) => {
    if (id == null) return "Todos los destinos";
    return getDestino(id)?.nombre_destino || "—";
  };
  const duracion = (plan) => Number(plan.ext.duracion_dias_plan) || 1;
  function imagen(item) {
    if (item?.imagen_item) return item.imagen_item;
    const d = item && getDestino(item.id_destino_item);
    return d?.imagen_destino && !/^destinos\//.test(d.imagen_destino)
      ? d.imagen_destino
      : "imagenes/fondo-borroso.webp";
  }
  return {
    getItem,
    destinoNombre,
    duracion,
    noches: (plan) => Math.max(duracion(plan) - 1, 1),
    imagen,
    cupos: (plan) => Number(plan.ext.cupos_plan) || 0,
    incluye: (plan) => lines(plan.ext.incluye_plan),
    noIncluye: (plan) => lines(plan.ext.no_incluye_plan),
    itinerario: (plan) =>
      lines(plan.ext.itinerario_plan).map((line, i) => {
        const [titulo, ...resto] = line.split("|");
        return {
          dia: i + 1,
          titulo: titulo.trim(),
          descripcion: resto.join("|").trim(),
        };
      }),
    galeria(plan) {
      const fotos = lines(plan.ext.galeria_plan);
      return fotos.length ? fotos : [imagen(plan)];
    },
    hotelDe: (plan) =>
      plan.ext.id_hotel_incluido_plan
        ? getItem(plan.ext.id_hotel_incluido_plan)
        : null,
    transporteDe: (plan) =>
      plan.ext.id_transporte_incluido_plan
        ? getItem(plan.ext.id_transporte_incluido_plan)
        : null,
    actividadesDe: (plan) =>
      String(plan.ext.ids_actividades_plan || "")
        .split(",")
        .map((s) => getItem(s.trim()))
        .filter(Boolean),
  };
}
