-- =====================================================================
-- CPC - Migración a la Fase 4 (cotizaciones, ventas, reservas, abonos y boletas)
-- SOLO si ya tienes la base cpc_db de la Fase 3 y no quieres borrarla.
-- Si empiezas de cero, importa cpc_auth.sql y no uses este archivo.
-- Uso:  mysql -u root -p < database/migracion_fase4.sql
-- =====================================================================
USE cpc_db;
SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- Cotizaciones, ventas, abonos y boletas (Fase 4)
-- cotizaciones  : lista de servicios con precios CONGELADOS. 'abierto' = guardada; 'confirmado' = ya tiene venta.
-- detalles_ventas: una línea por servicio de la cotización (cantidad, precio, descuento).
-- ventas        : la compra (en pantalla se llama "reserva"). Una cotización tiene como máximo UNA venta.
-- reservas      : una fila por cada línea de la venta (fechas y estado).
-- abonos        : pagos de una venta. No se editan ni se borran.
-- ---------------------------------------------------------------------
CREATE TABLE cotizaciones (
  id_cotizacion                   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_usuario_cotizacion           INT UNSIGNED NOT NULL,
  id_destino_principal_cotizacion INT UNSIGNED NULL,
  estado_cotizacion               ENUM('abierto','confirmado') NOT NULL DEFAULT 'abierto',
  porcentaje_impuesto_cotizacion  DECIMAL(5,2) NOT NULL,          -- IVA vigente cuando se hizo (5.00 = 5 %)
  codigo_descuento_cotizacion     VARCHAR(30) NULL,
  fecha_viaje_cotizacion          DATE NULL,
  subtotal_cotizacion             DECIMAL(12,2) NOT NULL,
  descuento_cotizacion            DECIMAL(12,2) NOT NULL DEFAULT 0,
  impuesto_cotizacion             DECIMAL(12,2) NOT NULL,
  total_cotizacion                DECIMAL(12,2) NOT NULL,
  fecha_creacion_cotizacion       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_cotizacion),
  KEY idx_cotizaciones_usuario (id_usuario_cotizacion),
  CONSTRAINT fk_cotizaciones_usuario FOREIGN KEY (id_usuario_cotizacion) REFERENCES usuarios (id_usuario),
  CONSTRAINT fk_cotizaciones_destino FOREIGN KEY (id_destino_principal_cotizacion) REFERENCES destinos (id_destino),
  CONSTRAINT ck_cotizaciones_montos CHECK (subtotal_cotizacion >= 0 AND descuento_cotizacion >= 0 AND impuesto_cotizacion >= 0 AND total_cotizacion >= 0)
) ENGINE=InnoDB;

CREATE TABLE detalles_ventas (
  id_detalle_venta        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_cotizacion_detalle   INT UNSIGNED NOT NULL,
  id_item_detalle         INT UNSIGNED NOT NULL,
  cantidad_detalle        INT UNSIGNED NOT NULL,
  precio_unitario_detalle DECIMAL(12,2) NOT NULL,                -- precio congelado
  descuento_detalle       DECIMAL(12,2) NOT NULL DEFAULT 0,      -- parte del descuento que le toca a esta línea
  observaciones_detalle   VARCHAR(200) NULL,
  fecha_agregado_detalle  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_detalle_venta),
  KEY idx_detalles_cotizacion (id_cotizacion_detalle),
  CONSTRAINT fk_detalles_cotizacion FOREIGN KEY (id_cotizacion_detalle) REFERENCES cotizaciones (id_cotizacion),
  CONSTRAINT fk_detalles_item FOREIGN KEY (id_item_detalle) REFERENCES catalogo_items (id_item),
  CONSTRAINT ck_detalles_valores CHECK (cantidad_detalle >= 1 AND precio_unitario_detalle >= 0 AND descuento_detalle >= 0)
) ENGINE=InnoDB;

CREATE TABLE ventas (
  id_venta             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_cotizacion_venta  INT UNSIGNED NOT NULL,
  fecha_venta          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id_usuario_venta     INT UNSIGNED NOT NULL,
  id_metodo_pago_venta TINYINT UNSIGNED NULL,
  id_estado_venta      TINYINT UNSIGNED NOT NULL DEFAULT 1,       -- 1 Pendiente, 2 Parcial, 3 Pagada, 4 Cancelada
  id_colegio_venta     INT UNSIGNED NULL,                         -- colegio del comprador si es estudiante
  preferencia_pago_venta ENUM('despues','abono','total') NOT NULL DEFAULT 'despues',  -- solo una intención
  PRIMARY KEY (id_venta),
  UNIQUE KEY uq_ventas_cotizacion (id_cotizacion_venta),
  KEY idx_ventas_usuario (id_usuario_venta),
  CONSTRAINT fk_ventas_cotizacion FOREIGN KEY (id_cotizacion_venta) REFERENCES cotizaciones (id_cotizacion),
  CONSTRAINT fk_ventas_usuario FOREIGN KEY (id_usuario_venta) REFERENCES usuarios (id_usuario),
  CONSTRAINT fk_ventas_metodo FOREIGN KEY (id_metodo_pago_venta) REFERENCES metodos_pagos (id_metodo_pago),
  CONSTRAINT fk_ventas_estado FOREIGN KEY (id_estado_venta) REFERENCES estados_ventas (id_estado_venta),
  CONSTRAINT fk_ventas_colegio FOREIGN KEY (id_colegio_venta) REFERENCES colegios (id_colegio)
) ENGINE=InnoDB;

CREATE TABLE reservas (
  id_reserva               INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_detalle_venta_reserva INT UNSIGNED NOT NULL,
  fecha_inicio_reserva     DATE NOT NULL,
  fecha_fin_reserva        DATE NOT NULL,
  estado_reserva           ENUM('confirmada','cancelada') NOT NULL DEFAULT 'confirmada',
  PRIMARY KEY (id_reserva),
  UNIQUE KEY uq_reservas_detalle (id_detalle_venta_reserva),
  CONSTRAINT fk_reservas_detalle FOREIGN KEY (id_detalle_venta_reserva) REFERENCES detalles_ventas (id_detalle_venta) ON DELETE CASCADE,
  CONSTRAINT ck_reservas_fechas CHECK (fecha_fin_reserva >= fecha_inicio_reserva)
) ENGINE=InnoDB;

CREATE TABLE abonos (
  id_abono         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_venta_abono   INT UNSIGNED NOT NULL,
  valor_abono      DECIMAL(12,2) NOT NULL,
  fecha_abono      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id_usuario_abono INT UNSIGNED NOT NULL,                        -- quién lo registró
  PRIMARY KEY (id_abono),
  KEY idx_abonos_venta (id_venta_abono),
  CONSTRAINT fk_abonos_venta FOREIGN KEY (id_venta_abono) REFERENCES ventas (id_venta),
  CONSTRAINT fk_abonos_usuario FOREIGN KEY (id_usuario_abono) REFERENCES usuarios (id_usuario),
  CONSTRAINT ck_abonos_valor CHECK (valor_abono > 0)
) ENGINE=InnoDB;

CREATE TABLE boletas (
  id_boleta         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  num_boleta        VARCHAR(40) NOT NULL,                        -- siempre en MAYÚSCULAS
  id_usuario_boleta INT UNSIGNED NOT NULL,
  PRIMARY KEY (id_boleta),
  UNIQUE KEY uq_boletas_numero (num_boleta),
  CONSTRAINT fk_boletas_usuario FOREIGN KEY (id_usuario_boleta) REFERENCES usuarios (id_usuario)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Venta de ejemplo (histórica: se hizo con IVA del 19 %, y por eso conserva ese porcentaje)
-- ---------------------------------------------------------------------
INSERT INTO cotizaciones (id_cotizacion, id_usuario_cotizacion, id_destino_principal_cotizacion, estado_cotizacion, porcentaje_impuesto_cotizacion, codigo_descuento_cotizacion, fecha_viaje_cotizacion, subtotal_cotizacion, descuento_cotizacion, impuesto_cotizacion, total_cotizacion, fecha_creacion_cotizacion) VALUES
  (1, 1, 1, 'confirmado', 19, NULL, '2026-09-10', 1665000, 0, 316350, 1981350, '2026-08-06 11:24:17');

INSERT INTO detalles_ventas (id_detalle_venta, id_cotizacion_detalle, id_item_detalle, cantidad_detalle, precio_unitario_detalle, descuento_detalle, observaciones_detalle, fecha_agregado_detalle) VALUES
  (1, 1, 2, 1, 550000, 0, 'Plan base para 1 persona', '2026-08-06 11:24:17'),
  (2, 1, 1, 2, 180000, 0, '2 noches en el hotel', '2026-08-06 11:24:17'),
  (3, 1, 3, 2, 120000, 0, 'Tour Islas del Rosario para 2 personas', '2026-08-06 11:24:17'),
  (4, 1, 4, 2, 60000, 0, 'City tour para 2 personas', '2026-08-06 11:24:17'),
  (5, 1, 5, 2, 95000, 0, 'Visita a Barú para 2 personas', '2026-08-06 11:24:17'),
  (6, 1, 6, 3, 45000, 0, 'Seguro por los 3 días del viaje', '2026-08-06 11:24:17'),
  (7, 1, 7, 1, 70000, 0, 'Traslado aeropuerto-hotel', '2026-08-06 11:24:17');

INSERT INTO ventas (id_venta, id_cotizacion_venta, fecha_venta, id_usuario_venta, id_metodo_pago_venta, id_estado_venta, id_colegio_venta) VALUES
  (1, 1, '2026-08-06 11:24:17', 1, 1, 3, 1);

INSERT INTO reservas (id_reserva, id_detalle_venta_reserva, fecha_inicio_reserva, fecha_fin_reserva, estado_reserva) VALUES
  (1, 1, '2026-09-10', '2026-09-12', 'confirmada'),
  (2, 2, '2026-09-10', '2026-09-11', 'confirmada'),
  (3, 3, '2026-09-11', '2026-09-11', 'confirmada'),
  (4, 4, '2026-09-12', '2026-09-12', 'confirmada'),
  (5, 5, '2026-09-12', '2026-09-12', 'confirmada'),
  (6, 6, '2026-09-10', '2026-09-12', 'confirmada'),
  (7, 7, '2026-09-10', '2026-09-10', 'confirmada');

INSERT INTO abonos (id_abono, id_venta_abono, valor_abono, fecha_abono, id_usuario_abono) VALUES
  (1, 1, 1000000, '2026-08-07', 1),
  (2, 1, 981350, '2026-08-20', 1);

INSERT INTO boletas (id_boleta, num_boleta, id_usuario_boleta) VALUES
  (1, 'CPC-2026-000123', 1);
