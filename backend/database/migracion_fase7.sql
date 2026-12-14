-- =====================================================================
-- CPC - Migración a la Fase 7 (pagos con Mercado Pago, modo de pruebas)
-- SOLO si ya tienes la base cpc_db de la Fase 6 y no quieres borrarla.
-- Si empiezas de cero, importa cpc_auth.sql y no uses este archivo.
-- Uso:  mysql -u root -p < database/migracion_fase7.sql
-- =====================================================================
USE cpc_db;
SET NAMES utf8mb4;

-- Método de pago nuevo (el sitio lo muestra en el paso "Pago" de la reserva)
INSERT INTO metodos_pagos (nombre_metodo)
SELECT 'Mercado Pago' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM metodos_pagos WHERE nombre_metodo = 'Mercado Pago');

-- Pagos aprobados por Mercado Pago que ya se convirtieron en abono.
-- payment_id_mp es UNIQUE: aunque el aviso llegue dos veces (regreso del cliente + webhook),
-- el abono se crea UNA sola vez.
CREATE TABLE IF NOT EXISTS pagos_mercadopago (
  id_pago_mp         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  payment_id_mp      VARCHAR(30) NOT NULL,
  id_venta_pago_mp   INT UNSIGNED NOT NULL,
  id_abono_pago_mp   INT UNSIGNED NOT NULL,
  monto_pago_mp      DECIMAL(12,2) NOT NULL,
  estado_pago_mp     VARCHAR(30) NOT NULL,
  fecha_pago_mp      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_pago_mp),
  UNIQUE KEY uq_pagos_mp_payment (payment_id_mp),
  KEY idx_pagos_mp_venta (id_venta_pago_mp),
  CONSTRAINT fk_pagos_mp_venta FOREIGN KEY (id_venta_pago_mp) REFERENCES ventas (id_venta),
  CONSTRAINT fk_pagos_mp_abono FOREIGN KEY (id_abono_pago_mp) REFERENCES abonos (id_abono)
) ENGINE=InnoDB;
