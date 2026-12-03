const pool = require("../config/db");

// Solo lectura y solo lo que ya es público en el sitio (planes y destinos activos).
async function planesActivos() {
  const [filas] = await pool.query(
    `SELECT i.id_item, i.nombre_item, i.descripcion_item, i.precio_base_item, i.unidad_venta_item,
            d.nombre_destino, p.duracion_dias_plan, p.cupos_plan, p.medio_transporte_plan, p.alimentacion_plan
       FROM catalogo_items i
       JOIN items_plan p ON p.id_item = i.id_item
       LEFT JOIN destinos d ON d.id_destino = i.id_destino_item
      WHERE i.tipo_item = 'PLAN' AND i.estado_item = 'activo'
        AND (d.id_destino IS NULL OR d.estado_destino = 'activo')
      ORDER BY i.id_item`
  );
  return filas;
}

async function destinosActivos() {
  const [filas] = await pool.query(
    `SELECT id_destino, nombre_destino, descripcion_destino
       FROM destinos WHERE estado_destino = 'activo' ORDER BY id_destino`
  );
  return filas;
}

module.exports = { planesActivos, destinosActivos };
