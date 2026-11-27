const { calcular } = require("./calculo");
const { IVA } = require("../config/negocio");
const serviciosRepository = require("../catalogos/servicios.repository");
const codigosRepository = require("./codigos.repository");

function errorConEstado(mensaje, status) {
  const error = new Error(mensaje);
  error.status = status;
  return error;
}

// Convierte lo que pidió el cliente (servicio + cantidad) en líneas con los PRECIOS DE LA BASE DE DATOS.
// Reglas: C1 a C3 y D1 a D2.
async function calcularCotizacion({ items, code }) {
  const ids = items.map((l) => l.id);
  if (new Set(ids).size !== ids.length) {
    throw errorConEstado("Hay un servicio repetido: sube la cantidad en lugar de agregarlo dos veces", 400);
  }

  const servicios = await serviciosRepository.obtenerPorIds(ids);
  const porId = new Map(servicios.map((s) => [s.id_item, s]));

  const lineas = items.map((pedido) => {
    const servicio = porId.get(pedido.id);

    if (!servicio || servicio.estado_item !== "activo") {
      throw errorConEstado(`El servicio ${pedido.id} no existe o no está disponible`, 400);
    }
    // Cotizar no descuenta cupos; solo se avisa si el plan ya no alcanza
    if (servicio.tipo_item === "PLAN" && pedido.quantity > Number(servicio.ext_cupos_plan)) {
      throw errorConEstado(`No hay cupos suficientes en "${servicio.nombre_item}" (disponibles: ${servicio.ext_cupos_plan})`, 409);
    }

    return {
      id: servicio.id_item,
      name: servicio.nombre_item,
      type: servicio.tipo_item,
      quantity: pedido.quantity,
      cantidad: pedido.quantity,
      precio: Number(servicio.precio_base_item),
      unit: servicio.unidad_venta_item,
      destination: servicio.id_destino_item,
      note: pedido.note || ""
    };
  });

  let tasa = 0;
  if (code) {
    const codigo = await codigosRepository.buscarActivo(code);
    if (!codigo) throw errorConEstado("Código de descuento inválido", 400);
    tasa = Number(codigo.porcentaje_descuento);
  }

  const resultado = calcular(lineas, tasa);

  // Misma forma que devolvía la simulación (/quotes), para que las pantallas no cambien
  return {
    items: resultado.lineas.map((l) => ({
      id: l.id,
      name: l.name,
      type: l.type,
      quantity: l.quantity,
      price: l.precio,
      total: l.total,
      discount: l.descuento,
      unit: l.unit,
      destination: l.destination,
      note: l.note
    })),
    subtotal: resultado.subtotal,
    discount: resultado.descuento,
    tax: resultado.impuesto,
    total: resultado.total,
    code,
    rate: tasa, // fracción de descuento aplicada (0.10 = 10 %)
    taxRate: IVA
  };
}

module.exports = { calcularCotizacion };
