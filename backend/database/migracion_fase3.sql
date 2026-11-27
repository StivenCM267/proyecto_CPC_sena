-- =====================================================================
-- CPC - Migración a la Fase 3 (códigos de descuento)
-- SOLO si ya tienes la base cpc_db de la Fase 2 y no quieres borrarla.
-- Si empiezas de cero, importa cpc_auth.sql y no uses este archivo.
-- Uso:  mysql -u root -p < database/migracion_fase3.sql
-- =====================================================================
USE cpc_db;
SET NAMES utf8mb4;

CREATE TABLE codigos_descuento (
  id_codigo            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo               VARCHAR(30) NOT NULL,          -- siempre en MAYÚSCULAS
  porcentaje_descuento DECIMAL(5,4) NOT NULL,         -- fracción: 0.1000 = 10 %
  estado_codigo        ENUM('activo','inactivo') NOT NULL DEFAULT 'activo',
  PRIMARY KEY (id_codigo),
  UNIQUE KEY uq_codigos_codigo (codigo),
  CONSTRAINT ck_codigos_porcentaje CHECK (porcentaje_descuento > 0 AND porcentaje_descuento <= 1)
) ENGINE=InnoDB;

INSERT INTO codigos_descuento (id_codigo, codigo, porcentaje_descuento, estado_codigo) VALUES
  (1, 'PROM11', 0.1000, 'activo'),
  (2, 'CPC2026', 0.0500, 'activo');
