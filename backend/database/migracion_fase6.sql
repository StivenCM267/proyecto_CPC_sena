-- =====================================================================
-- CPC - Migración a la Fase 6 (recuperación de contraseña por correo)
-- SOLO si ya tienes la base cpc_db de la Fase 5 y no quieres borrarla.
-- Si empiezas de cero, importa cpc_auth.sql y no uses este archivo.
-- Uso:  mysql -u root -p < database/migracion_fase6.sql
-- =====================================================================
USE cpc_db;
SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- Recuperación de contraseña (Fase 6)
-- Se guarda solo el HASH (SHA-256) del token que viaja por correo, nunca el token.
-- Cada enlace vale 30 minutos y se puede usar una sola vez.
-- ---------------------------------------------------------------------
CREATE TABLE recuperaciones_password (
  id_recuperacion         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_usuario_recuperacion INT UNSIGNED NOT NULL,
  token_hash_recuperacion CHAR(64) NOT NULL,
  expira_recuperacion     DATETIME NOT NULL,
  usada_recuperacion      TINYINT(1) NOT NULL DEFAULT 0,
  fecha_recuperacion      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_recuperacion),
  UNIQUE KEY uq_recuperaciones_token (token_hash_recuperacion),
  KEY idx_recuperaciones_usuario (id_usuario_recuperacion, fecha_recuperacion),
  CONSTRAINT fk_recuperaciones_usuario
    FOREIGN KEY (id_usuario_recuperacion) REFERENCES usuarios (id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB;
