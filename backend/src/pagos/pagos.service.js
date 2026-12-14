// Pagos con Mercado Pago (modo de pruebas). Un pago APROBADO se convierte en un abono de la venta,
// con las mismas reglas de siempre (docs/REGLAS_DE_NEGOCIO.md, secciones 8 y 9): el abono no supera el saldo
// y el estado de la venta (Pendiente → Parcial → Pagada) se calcula solo. Todo en UNA transacción.
const { conTransaccion } = require("../config/transaccion");
const { dinero } = require("../cotizaciones/calculo");
const mp = require("../config/mercadopago");
const ventasRepo = require("../ventas/ventas.repository");
const repo = require("./pagos.repository");

const ESTADO = { PARCIAL: 2, PAGADA: 3, CANCELADA: 4 };
const NOMBRE_ESTADO = { 1: "pendiente", 2: "parcial", 3: "pagada", 4: "cancelada" };
const PORCENTAJE_ABONO = 0.3; // el mismo 30 % que muestra la pantalla de reserva

const error = (mensaje, status) => Object.assign(new Error(mensaje), { status });

// external_reference que viaja a Mercado Pago y vuelve en el pago: "CPC-V12" = venta 12
const referenciaDe = (idVenta) => `CPC-V${idVenta}`;
const ventaDeReferencia = (ref) => Number(/^CPC-V(\d+)$/.exec(String(ref || ""))?.[1]) || null;

const urlFrontend = () => (process.env.FRONTEND_URL || (process.env.CORS_ORIGIN || "http://localhost:5173").split(",")[0]).trim().replace(/\/+$/, "");

/* ---------------- 1. Crear el enlace de pago ---------------- */
async function crearPreferencia(usuario, { ventaId, modo }) {
  const venta = await repo.ventaConSaldo(ventaId);
  if (!venta || venta.id_usuario_venta !== usuario.id) throw error("Reserva no encontrada.", 404);
  if (venta.id_estado_venta === ESTADO.CANCELADA) throw error("La reserva está cancelada: no se puede pagar.", 409);

  const total = Number(venta.total_cotizacion);
  const saldo = dinero(total - Number(venta.pagado));
  if (saldo <= 0) throw error("Esta reserva ya está pagada.", 409);

  // Sin modo: si eligió "abono" y aún no ha pagado nada, se cobra el 30 %; en cualquier otro caso, el saldo
  const modoFinal = modo || (venta.preferencia_pago_venta === "abono" && Number(venta.pagado) === 0 ? "abono" : "saldo");
  const saldoCobrable = Math.ceil(saldo); // pesos enteros
  const monto = modoFinal === "abono" ? Math.min(Math.round(total * PORCENTAJE_ABONO), saldoCobrable) : saldoCobrable;

  const referencia = referenciaDe(venta.id_venta);
  const base = process.env.MP_NOTIFICATION_URL?.trim().replace(/\/+$/, "");
  const preferencia = await mp.crearPreferencia({
    titulo: `Reserva CPC #${venta.id_venta} (${modoFinal === "abono" ? "abono 30 %" : "saldo"})`,
    monto,
    referencia,
    urlRetorno: `${urlFrontend()}/pago/resultado`,
    urlNotificacion: base ? `${base}/api/pagos/mercadopago/webhook` : null,
    retornoAutomatico: process.env.MP_AUTO_RETURN === "true"
  });

  return { ventaId: venta.id_venta, modo: modoFinal, monto, preferenciaId: preferencia.id, urlPago: preferencia.enlace };
}

/* ---------------- 2. Convertir un pago aprobado en abono ---------------- */
// `usuarioId`: quien confirma desde el sitio (debe ser el dueño de la venta). En el webhook es null.
async function aplicarPago(pago, usuarioId = null) {
  const idVenta = ventaDeReferencia(pago.external_reference);
  if (!idVenta) throw error("Este pago no pertenece a una reserva de CPC.", 400);
  if (pago.currency_id !== "COP") throw error("El pago no está en pesos colombianos (COP).", 400);

  const paymentId = String(pago.id);
  const monto = dinero(Number(pago.transaction_amount));
  const base = { ventaId: idVenta, paymentId, estado: pago.status, detalle: pago.status_detail || "", monto };

  return conTransaccion(async (cx) => {
    const venta = await ventasRepo.obtenerVentaBloqueada(cx, idVenta); // bloquea la venta: dos avisos del mismo pago se turnan
    if (!venta || (usuarioId !== null && venta.id_usuario_venta !== usuarioId)) throw error("Reserva no encontrada.", 404);

    const total = Number(venta.total_cotizacion);
    const pagadoAntes = await ventasRepo.sumaAbonos(cx, idVenta);
    const resultado = (extra) => ({ ...base, aplicado: false, yaRegistrado: false, saldo: dinero(total - pagadoAntes), estadoVenta: NOMBRE_ESTADO[venta.id_estado_venta], ...extra });

    if (pago.status !== "approved") return resultado(); // pendiente, en proceso, rechazado...: no se registra nada
    if (await repo.pagoPorPaymentId(cx, paymentId)) return resultado({ yaRegistrado: true }); // ya se había aplicado

    if (venta.id_estado_venta === ESTADO.CANCELADA) {
      throw error(`La reserva está cancelada. Escríbenos con el número de pago ${paymentId} para revisarlo.`, 409);
    }
    const saldo = dinero(total - pagadoAntes);
    // Mercado Pago cobra pesos enteros: si el saldo tiene centavos, la diferencia (< $1) se da por pagada
    const valor = monto > saldo && monto - saldo < 1 ? saldo : monto;
    if (valor <= 0 || valor > saldo) {
      throw error(`El pago ($${monto}) no cabe en el saldo pendiente ($${saldo}). Escríbenos con el número de pago ${paymentId}.`, 409);
    }

    const idAbono = await ventasRepo.insertarAbono(cx, { idVenta, valor, fecha: null, idUsuario: usuarioId ?? venta.id_usuario_venta });
    const pagadoDespues = dinero(pagadoAntes + valor);
    const estadoNuevo = pagadoDespues >= total ? ESTADO.PAGADA : ESTADO.PARCIAL;
    await ventasRepo.actualizarEstadoVenta(cx, idVenta, estadoNuevo);
    await repo.insertarPago(cx, { paymentId, idVenta, idAbono, monto: valor, estado: pago.status });

    return { ...base, monto: valor, aplicado: true, yaRegistrado: false, saldo: dinero(total - pagadoDespues), estadoVenta: NOMBRE_ESTADO[estadoNuevo] };
  });
}

/* ---------------- 3. Entradas: regreso del cliente y webhook ---------------- */
async function confirmarPago(usuario, paymentId) {
  return aplicarPago(await mp.obtenerPago(paymentId), usuario.id);
}

async function procesarNotificacion(paymentId) {
  return aplicarPago(await mp.obtenerPago(paymentId), null);
}

module.exports = { crearPreferencia, confirmarPago, procesarNotificacion };
