-- =====================================================================
-- CPC - Migración a la Fase 5 (contacto y newsletter)
-- SOLO si ya tienes la base cpc_db de la Fase 4 y no quieres borrarla.
-- Si empiezas de cero, importa cpc_auth.sql y no uses este archivo.
-- Uso:  mysql -u root -p < database/migracion_fase5.sql
-- =====================================================================
USE cpc_db;
SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- Comunicación (Fase 5): mensajes del formulario de contacto y suscriptores del newsletter
-- ---------------------------------------------------------------------
CREATE TABLE mensajes_contacto (
  id_mensaje     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre_mensaje VARCHAR(100) NOT NULL,
  correo_mensaje VARCHAR(150) NOT NULL,
  asunto_mensaje VARCHAR(100) NOT NULL,
  texto_mensaje  VARCHAR(2000) NOT NULL,
  fecha_mensaje  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_mensaje),
  KEY idx_mensajes_fecha (fecha_mensaje)
) ENGINE=InnoDB;

CREATE TABLE suscriptores_newsletter (
  id_suscriptor     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre_suscriptor VARCHAR(100) NULL,
  correo_suscriptor VARCHAR(150) NOT NULL,
  fecha_suscripcion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_suscriptor),
  UNIQUE KEY uq_suscriptores_correo (correo_suscriptor)
) ENGINE=InnoDB;
