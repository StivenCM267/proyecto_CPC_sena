-- =====================================================================
-- CPC - Migración a la Fase 1 (catálogos)
-- SOLO si ya tienes la base cpc_db de la Fase 0 y no quieres borrarla.
-- Si empiezas de cero, importa cpc_auth.sql y no uses este archivo.
-- Uso:  mysql -u root -p < database/migracion_fase1.sql
-- =====================================================================
USE cpc_db;
SET NAMES utf8mb4;

-- Evitan duplicados en catálogos que ya existían
ALTER TABLE estados_usuario ADD UNIQUE KEY uq_estados_usuario_desc (descripcion_estado);
ALTER TABLE estados_colegio ADD UNIQUE KEY uq_estados_colegio_desc (descripcion_estado);
ALTER TABLE colegios        ADD UNIQUE KEY uq_colegios_nombre (nombre_colegio);

CREATE TABLE estados_ventas (
  id_estado_venta    TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  descripcion_estado VARCHAR(30) NOT NULL,
  PRIMARY KEY (id_estado_venta),
  UNIQUE KEY uq_estados_ventas_desc (descripcion_estado)
) ENGINE=InnoDB;

CREATE TABLE metodos_pagos (
  id_metodo_pago TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre_metodo  VARCHAR(60) NOT NULL,
  PRIMARY KEY (id_metodo_pago),
  UNIQUE KEY uq_metodos_pagos_nombre (nombre_metodo)
) ENGINE=InnoDB;

CREATE TABLE destinos (
  id_destino          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre_destino      VARCHAR(150) NOT NULL,
  descripcion_destino TEXT NOT NULL,
  imagen_destino      VARCHAR(255) NULL,       -- ruta, Ej: destinos/cartagena.jpg
  estado_destino      ENUM('activo','inactivo') NOT NULL DEFAULT 'activo',
  PRIMARY KEY (id_destino),
  UNIQUE KEY uq_destinos_nombre (nombre_destino)
) ENGINE=InnoDB;

INSERT INTO estados_ventas (id_estado_venta, descripcion_estado) VALUES
  (1, 'Pendiente'),
  (2, 'Parcial'),
  (3, 'Pagado'),
  (4, 'Cancelado');

INSERT INTO metodos_pagos (id_metodo_pago, nombre_metodo) VALUES
  (1, 'Tarjeta de crédito'),
  (2, 'Tarjeta débito'),
  (3, 'PSE'),
  (4, 'Nequi'),
  (5, 'Efectivo');

INSERT INTO destinos (id_destino, nombre_destino, descripcion_destino, imagen_destino, estado_destino) VALUES
  (1, 'Cartagena de Indias, Bolívar', 'Ciudad amurallada patrimonio de la humanidad.', 'destinos/cartagena.jpg', 'activo'),
  (2, 'Guatapé, Antioquia', 'Pueblo colorido conocido por sus zócalos y su cercanía al embalse.', 'destinos/guatape.jpg', 'activo'),
  (3, 'San Andrés Isla', 'Mar de siete colores, playas de arena blanca y cultura raizal.', 'imagenes/sandres.webp', 'activo'),
  (4, 'Santa Marta y Sierra Nevada, Magdalena', 'Bahía histórica, playas del Tayrona y la montaña costera más alta del mundo.', 'imagenes/nevada.webp', 'activo'),
  (5, 'Eje Cafetero, Quindío', 'Paisaje cultural cafetero, fincas, cascadas y pueblos de montaña.', 'imagenes/cafetero.webp', 'activo');
