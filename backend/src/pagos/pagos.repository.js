const pool = require("../config/db");

// Venta + total + lo ya abonado, sin bloquear (para armar el enlace de pago)
async function ventaConSaldo(idVenta) {
  const [filas] = await pool.execute(
    `SELECT v.id_venta, v.id_usuario_venta, v.id_estado_venta, v.preferencia_pago_venta, c.total_cotizacion,
            (SELECT COALESCE(SUM(a.valor_abono), 0) FROM abonos a WHERE a.id_venta_abono = v.id_venta) AS pagado
     FROM ventas v JOIN cotizaciones c ON c.id_cotizacion = v.id_cotizacion_venta
     WHERE v.id_venta = ?`,
    [idVenta]
  );
  return filas[0] || null;
}

async function pagoPorPaymentId(cx, paymentId) {
  const [filas] = await cx.execute("SELECT id_pago_mp, id_abono_pago_mp FROM pagos_mercadopago WHERE payment_id_mp = ?", [paymentId]);
  return filas[0] || null;
}

async function insertarPago(cx, p) {
  const [r] = await cx.execute(
    `INSERT INTO pagos_mercadopago (payment_id_mp, id_venta_pago_mp, id_abono_pago_mp, monto_pago_mp, estado_pago_mp)
     VALUES (?, ?, ?, ?, ?)`,
    [p.paymentId, p.idVenta, p.idAbono, p.monto, p.estado]
  );
  return r.insertId;
}

module.exports = { ventaConSaldo, pagoPorPaymentId, insertarPago };
