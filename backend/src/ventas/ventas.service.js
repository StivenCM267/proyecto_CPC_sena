// Reglas de ventas, cupos, abonos y cancelaciones (docs/REGLAS_DE_NEGOCIO.md, secciones 6 a 12).
// Todo lo que toca dinero, cupos o estados corre dentro de UNA transacción: o se guarda todo, o nada (regla 13.1).
const { conTransaccion } = require("../config/transaccion");
const { puede } = require("../config/permisos");
const { IVA } = require("../config/negocio");
const { dinero, totalesDe } = require("../cotizaciones/calculo");
const { calcularCotizacion } = require("../cotizaciones/cotizaciones.service");
const repo = require("./ventas.repository");
const catalogosRepo = require("../catalogos/catalogos.repository");
const serviciosRepo = require("../catalogos/servicios.repository");
const usuariosRepo = require("../admin/usuarios.repository");

const ESTADO = { PENDIENTE: 1, PARCIAL: 2, PAGADA: 3, CANCELADA: 4 };
const NOMBRE_ESTADO = { 1: "pendiente", 2: "parcial", 3: "pagada", 4: "cancelada" };
const IVA_PORCENTAJE = Math.round(IVA * 10000) / 100; // 0.05 -> 5

const error = (mensaje, status) => Object.assign(new Error(mensaje), { status });
const esPersonal = (rol) => rol === "admin" || rol === "empleado";

/* ---------------- Utilidades ---------------- */
const hoyColombia = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());

// Regla 6.2: la fecha de viaje debe ser posterior a hoy (y ser una fecha real)
function validarFechaFutura(fecha) {
  const real = new Date(`${fecha}T00:00:00Z`);
  if (Number.isNaN(real.getTime()) || real.toISOString().slice(0, 10) !== fecha || fecha <= hoyColombia()) {
    throw error("Selecciona una fecha futura.", 400);
  }
}

function traducirError(e) {
  if (e.code === "ER_DUP_ENTRY") return error("Esta cotización ya tiene una venta", 409);
  if (e.code === "ER_NO_REFERENCED_ROW_2") return error("Uno de los valores seleccionados no existe", 400);
  return e;
}

const aItem = (l) => ({
  id: l.idItem,
  name: l.nombre,
  type: l.tipo,
  quantity: Number(l.cantidad),
  price: Number(l.precio),
  discount: Number(l.descuento || 0),
  total: dinero(l.cantidad * l.precio - Number(l.descuento || 0)),
  note: l.nota || "",
  destination: l.destino
});

// Cupos: solo los PLANES tienen. `delta` positivo = se consumen; negativo = se devuelven (regla 7.x)
function cuposPorPlan(lineas) {
  const mapa = new Map();
  for (const l of lineas) {
    if (l.tipo === "PLAN") mapa.set(l.idItem, (mapa.get(l.idItem) || 0) + Number(l.cantidad));
  }
  return mapa;
}

function diferenciaCupos(antes, despues) {
  const a = cuposPorPlan(antes);
  const d = cuposPorPlan(despues);
  const delta = new Map();
  for (const id of new Set([...a.keys(), ...d.keys()])) delta.set(id, (d.get(id) || 0) - (a.get(id) || 0));
  return delta;
}

// Bloquea las filas de los planes mientras dura la transacción: si dos personas piden el último
// cupo a la vez, una espera a la otra y solo una lo consigue (regla 7.4).
async function aplicarCupos(cx, deltas) {
  const ids = [...deltas.keys()].filter((id) => deltas.get(id) !== 0).sort((a, b) => a - b);
  for (const plan of await repo.bloquearPlanes(cx, ids)) {
    const delta = deltas.get(plan.id_item);
    if (delta > 0 && Number(plan.cupos_plan) < delta) {
      const [item] = await repo.itemsPorIds(cx, [plan.id_item]);
      throw error(`No hay cupos suficientes en "${item?.nombre_item ?? "el plan"}" (disponibles: ${plan.cupos_plan})`, 409);
    }
    await repo.ajustarCupos(cx, plan.id_item, delta);
  }
}

// Misma forma que devolvía la simulación (booking), para que las pantallas no cambien
async function armarReserva(cx, idVenta) {
  const v = await repo.obtenerVentaBloqueada(cx, idVenta);
  const lineas = await repo.lineasDeCotizacion(cx, v.id_cotizacion_venta);
  const pagos = await repo.abonosDeVenta(cx, idVenta);
  return {
    id: v.id_venta,
    user_id: v.id_usuario_venta,
    date: v.fecha_viaje || "",
    created_at: v.fecha_venta,
    total: Number(v.total_cotizacion),
    items: lineas.map(aItem),
    status: NOMBRE_ESTADO[v.id_estado_venta],
    pricing: {
      subtotal: Number(v.subtotal_cotizacion),
      discount: Number(v.descuento_cotizacion),
      tax: Number(v.impuesto_cotizacion),
      total: Number(v.total_cotizacion)
    },
    payments: pagos.map((p) => ({ ...p, amount: Number(p.amount), reference: "Abono registrado" }))
  };
}

// Convierte el cálculo del servidor en las filas que se guardan (con el descuento repartido por línea: regla 5.5)
function lineasDesdeCalculo(calculo) {
  return calculo.items.map((i) => ({
    idItem: i.id, nombre: i.name, tipo: i.type, cantidad: i.quantity, precio: i.price,
    descuento: i.discount, nota: i.note, destino: i.destination
  }));
}

const primerDestino = (lineas) => lineas.find((l) => l.destino != null)?.destino ?? null; // regla 4.18

/* ---------------- Cotizaciones guardadas ---------------- */
// Reglas 4.13 a 4.16: requiere sesión; queda 'abierta'; no descuenta cupos ni exige fecha
async function guardarCotizacion(usuario, datos) {
  const calculo = await calcularCotizacion({ items: datos.items, code: datos.code });
  const lineas = lineasDesdeCalculo(calculo);

  try {
    const id = await conTransaccion(async (cx) => {
      const idCotizacion = await repo.insertarCotizacion(cx, {
        idUsuario: usuario.id, idDestino: primerDestino(lineas), estado: "abierto",
        porcentajeIva: IVA_PORCENTAJE, codigo: calculo.code, fechaViaje: datos.date ?? null,
        subtotal: calculo.subtotal, descuento: calculo.discount, impuesto: calculo.tax, total: calculo.total
      });
      for (const l of lineas) await repo.insertarDetalle(cx, idCotizacion, l);
      return idCotizacion;
    });

    return {
      id, date: datos.date || undefined, total: calculo.total, items: lineas.map(aItem),
      pricing: { subtotal: calculo.subtotal, discount: calculo.discount, tax: calculo.tax, total: calculo.total },
      kind: "quote", status: "pendiente", payments: []
    };
  } catch (e) {
    throw traducirError(e);
  }
}

/* ---------------- Reservar ---------------- */
async function reservar(usuario, datos) {
  validarFechaFutura(datos.date);

  // Si viene de servicios sueltos, el servidor valida y calcula ANTES de abrir la transacción
  const calculo = datos.cotizacionId ? null : await calcularCotizacion({ items: datos.items, code: datos.code });

  try {
    return await conTransaccion(async (cx) => {
      let idCotizacion;
      let idComprador;
      let lineas;
      let totales;

      if (datos.cotizacionId) {
        // Convertir una cotización guardada en venta: se usan los precios CONGELADOS (regla 4.14)
        const cot = await repo.obtenerCotizacionBloqueada(cx, datos.cotizacionId);
        if (!cot || (cot.id_usuario_cotizacion !== usuario.id && !esPersonal(usuario.rol))) {
          throw error("Cotización no encontrada.", 404);
        }
        if (cot.estado_cotizacion !== "abierto") throw error("Esta cotización ya fue reservada.", 409);

        lineas = await repo.lineasDeCotizacion(cx, cot.id_cotizacion);
        const inactivo = lineas.find((l) => l.estadoItem !== "activo");
        if (inactivo) throw error(`El servicio "${inactivo.nombre}" ya no está disponible. Crea una cotización nueva.`, 409);

        idCotizacion = cot.id_cotizacion;
        idComprador = cot.id_usuario_cotizacion;
        totales = { total: Number(cot.total_cotizacion) };
        await aplicarCupos(cx, cuposPorPlan(lineas)); // primero los cupos (regla 7.2)
        await repo.actualizarCotizacion(cx, idCotizacion, { estado_cotizacion: "confirmado", fecha_viaje_cotizacion: datos.date });
      } else {
        idComprador = usuario.id;
        lineas = lineasDesdeCalculo(calculo);
        totales = { total: calculo.total };
        // Los cupos se bloquean ANTES de escribir nada más: así dos reservas simultáneas se turnan
        // en lugar de esperarse entre sí, y solo una consigue el último cupo (regla 7.4).
        await aplicarCupos(cx, cuposPorPlan(lineas));
        idCotizacion = await repo.insertarCotizacion(cx, {
          idUsuario: idComprador, idDestino: primerDestino(lineas), estado: "confirmado",
          porcentajeIva: IVA_PORCENTAJE, codigo: calculo.code, fechaViaje: datos.date,
          subtotal: calculo.subtotal, descuento: calculo.discount, impuesto: calculo.tax, total: calculo.total
        });
        for (const l of lineas) l.id_detalle_venta = await repo.insertarDetalle(cx, idCotizacion, l);
      }

      let idMetodo = null;
      if (datos.paymentMethod) {
        const metodo = await repo.metodoPorNombre(cx, datos.paymentMethod);
        if (!metodo) throw error("Método de pago inválido.", 400);
        idMetodo = metodo.id_metodo_pago;
      }

      const idVenta = await repo.insertarVenta(cx, {
        idCotizacion, idUsuario: idComprador, idMetodo, idColegio: await repo.colegioDeUsuario(cx, idComprador), // regla 6.9
        preferencia: datos.paymentMode
      });
      for (const l of lineas) await repo.insertarReserva(cx, l.id_detalle_venta, datos.date);

      const reserva = await armarReserva(cx, idVenta);
      const montoPedido = datos.paymentMode === "total" ? totales.total : datos.paymentMode === "abono" ? Math.round(totales.total * 0.3) : 0;
      return {
        ...reserva,
        date: datos.date,
        kind: "booking",
        pricing: { ...reserva.pricing, paymentPreference: { mode: datos.paymentMode, method: datos.paymentMethod || "", requestedAmount: montoPedido } }
      };
    });
  } catch (e) {
    throw traducirError(e);
  }
}

/* ---------------- Cancelar ---------------- */
// Reglas 10.1 a 10.3
async function cancelarVenta(usuario, idVenta) {
  return conTransaccion(async (cx) => {
    const venta = await repo.obtenerVentaBloqueada(cx, idVenta);
    const puedeCancelar = venta && (venta.id_usuario_venta === usuario.id || (esPersonal(usuario.rol) && puede(usuario.rol, "ventas", "editar")));
    if (!puedeCancelar) throw error("Reserva no encontrada.", 404);
    if (venta.id_estado_venta === ESTADO.CANCELADA) throw error("La reserva ya está cancelada.", 409);
    if ((await repo.sumaAbonos(cx, idVenta)) > 0) {
      throw error("La reserva tiene abonos: no se puede cancelar desde el sistema.", 409);
    }
    await cancelarDentro(cx, venta);
    return { ok: true };
  });
}

async function cancelarDentro(cx, venta) {
  const lineas = await repo.lineasDeCotizacion(cx, venta.id_cotizacion_venta);
  const devolver = new Map([...cuposPorPlan(lineas)].map(([id, n]) => [id, -n]));
  await aplicarCupos(cx, devolver); // los cupos vuelven (regla 7.3)
  await repo.actualizarEstadoVenta(cx, venta.id_venta, ESTADO.CANCELADA);
  await repo.cancelarReservasDeCotizacion(cx, venta.id_cotizacion_venta);
}

/* ---------------- Abonos ---------------- */
// Reglas 8.1 a 8.6 y 9.1 a 9.4
async function registrarAbono(usuario, idVenta, datos) {
  return conTransaccion(async (cx) => {
    const venta = await repo.obtenerVentaBloqueada(cx, idVenta);
    if (!venta) throw error("Venta no encontrada.", 404);
    if (venta.id_estado_venta === ESTADO.CANCELADA) throw error("No se puede abonar a una venta cancelada.", 409);

    const total = Number(venta.total_cotizacion);
    const pagado = await repo.sumaAbonos(cx, idVenta);
    const valor = dinero(datos.valor_abono);
    if (dinero(pagado + valor) > total) {
      throw error(`El abono supera el saldo pendiente (${dinero(total - pagado)}).`, 400);
    }

    let fecha = null;
    if (datos.fecha_abono) {
      const dia = datos.fecha_abono.slice(0, 10);
      if (dia > hoyColombia()) throw error("La fecha del abono no puede ser futura.", 400);
      fecha = `${dia} 12:00:00`;
    }

    const id = await repo.insertarAbono(cx, { idVenta, valor, fecha, idUsuario: usuario.id });
    await repo.actualizarEstadoVenta(cx, idVenta, dinero(pagado + valor) >= total ? ESTADO.PAGADA : ESTADO.PARCIAL);
    return { ok: true, id };
  });
}

/* ---------------- Ajustes de una venta (personal) ---------------- */
// Reglas 11.1 a 11.7. cambio: { tipo: 'agregar' | 'editar' | 'quitar', idDetalle?, datos? }
async function ajustarVenta(usuario, idVenta, cambio) {
  return conTransaccion(async (cx) => {
    const venta = await repo.obtenerVentaBloqueada(cx, idVenta);
    if (!venta) throw error("Venta no encontrada.", 404);
    if (venta.id_estado_venta === ESTADO.CANCELADA) throw error("La venta está cancelada y no se puede modificar.", 409);

    const antes = await repo.lineasDeCotizacion(cx, venta.id_cotizacion_venta);
    let lineas = antes.map((l) => ({ ...l }));
    const esAdmin = usuario.rol === "admin";
    const d = cambio.datos || {};

    if (cambio.tipo === "agregar") {
      if (lineas.some((l) => l.idItem === d.id)) {
        throw error("Ese servicio ya está en la venta: edita su cantidad.", 400);
      }
      const [item] = await repo.itemsPorIds(cx, [d.id]);
      if (!item || item.estado_item !== "activo") throw error("El servicio no existe o no está disponible.", 400);

      const precioCatalogo = Number(item.precio_base_item);
      const precio = d.price ?? precioCatalogo;
      const descuento = d.discount ?? 0;
      // Regla 11.4: precio y descuento a mano solo el administrador
      if (!esAdmin && (precio !== precioCatalogo || descuento !== 0)) {
        throw error("Solo un administrador puede cambiar precios o descuentos.", 403);
      }
      lineas.push({
        nuevo: true, idItem: item.id_item, nombre: item.nombre_item, tipo: item.tipo_item,
        destino: item.id_destino_item, cantidad: d.quantity, precio, descuento, nota: d.note || ""
      });
    } else {
      const linea = lineas.find((l) => l.id_detalle_venta === cambio.idDetalle);
      if (!linea) throw error("Servicio no encontrado.", 404);

      if (cambio.tipo === "quitar") {
        lineas = lineas.filter((l) => l !== linea);
      } else {
        if (d.id != null && d.id !== linea.idItem) {
          throw error("Para cambiar de servicio, quita este y agrega el nuevo.", 400);
        }
        const precio = d.price ?? Number(linea.precio);
        const descuento = d.discount ?? Number(linea.descuento);
        if (!esAdmin && (precio !== Number(linea.precio) || descuento !== Number(linea.descuento))) {
          throw error("Solo un administrador puede cambiar precios o descuentos.", 403);
        }
        Object.assign(linea, {
          cantidad: d.quantity ?? linea.cantidad, precio, descuento, nota: d.note ?? linea.nota, editada: true
        });
      }
    }

    // Regla 11.3: el descuento no puede superar el valor de la línea
    for (const l of lineas) {
      if (Number(l.descuento) > dinero(l.cantidad * l.precio)) {
        throw error(`El descuento de "${l.nombre}" no puede ser mayor que su valor.`, 400);
      }
    }

    // Regla 11.7: sin servicios, la venta se cancela (si no tiene abonos)
    if (lineas.length === 0) {
      if ((await repo.sumaAbonos(cx, idVenta)) > 0) {
        throw error("No puedes quitar el último servicio: la venta tiene abonos.", 409);
      }
      await cancelarDentro(cx, venta);
      return { ok: true, cancelada: true };
    }

    // Cupos (regla 11.5): solo cambia la diferencia
    await aplicarCupos(cx, diferenciaCupos(antes, lineas));

    // Se guardan las líneas
    const conservadas = new Set(lineas.filter((l) => l.id_detalle_venta).map((l) => l.id_detalle_venta));
    for (const l of antes) if (!conservadas.has(l.id_detalle_venta)) await repo.borrarDetalle(cx, l.id_detalle_venta);
    for (const l of lineas) {
      if (l.nuevo) {
        const idDetalle = await repo.insertarDetalle(cx, venta.id_cotizacion_venta, l);
        await repo.insertarReserva(cx, idDetalle, venta.fecha_viaje || hoyColombia());
      } else if (l.editada) {
        await repo.actualizarDetalle(cx, l.id_detalle_venta, l);
      }
    }

    // Totales con el IVA de ESTA cotización (regla 4.15); el total no puede bajar de lo abonado (regla 11.6)
    const totales = totalesDe(lineas.map((l) => ({ cantidad: Number(l.cantidad), precio: Number(l.precio), descuento: Number(l.descuento) })), Number(venta.porcentaje_impuesto_cotizacion));
    const pagado = await repo.sumaAbonos(cx, idVenta);
    if (dinero(pagado) > totales.total) throw error("El total no puede ser menor que los abonos.", 400);

    await repo.actualizarCotizacion(cx, venta.id_cotizacion_venta, {
      subtotal_cotizacion: totales.subtotal, descuento_cotizacion: totales.descuento,
      impuesto_cotizacion: totales.impuesto, total_cotizacion: totales.total
    });
    await repo.actualizarEstadoVenta(cx, idVenta, pagado === 0 ? ESTADO.PENDIENTE : dinero(pagado) >= totales.total ? ESTADO.PAGADA : ESTADO.PARCIAL);
    return { ok: true };
  });
}

/* ---------------- Lecturas para el portal ---------------- */
async function portal(usuario) {
  const tablas = {};
  // Lo del usuario (solo lo suyo)
  for (const nombre of ["cotizaciones", "detalles_ventas", "ventas", "reservas", "abonos", "boletas"]) {
    tablas[nombre] = await repo.listarTabla(nombre, usuario.id);
  }
  // El catálogo y los estados que Mi cuenta necesita para mostrar nombres
  for (const nombre of ["destinos", "colegios", "curso", "metodos_pagos", "estados_ventas", "estados_usuario"]) {
    tablas[nombre] = await catalogosRepo.listar(nombre);
  }
  tablas.catalogo_items = await serviciosRepo.listar();
  tablas.usuario = await usuariosRepo.obtenerUsuario(usuario.id); // su perfil
  return tablas;
}

/* ---------------- Boletas ---------------- */
async function crearBoleta(usuario, codigo) {
  try {
    await repo.insertarBoleta(usuario.id, codigo);
    return { ok: true };
  } catch (e) {
    if (e.code === "ER_DUP_ENTRY") throw error("Esta boleta ya existe.", 409);
    throw e;
  }
}

module.exports = { guardarCotizacion, reservar, cancelarVenta, registrarAbono, ajustarVenta, portal, crearBoleta };
