-- =====================================================================
-- CPC - Caminantes por Colombia
-- Base de datos MÍNIMA para autenticación (registro / login / JWT)
-- Compatible con MySQL 8 y MariaDB 10.5+
--
-- Los nombres de tablas y columnas son los mismos que usa la simulación
-- (frontend/src/data/simulation.json), así que más adelante se pueden
-- agregar destinos, catálogo, ventas, etc. sin renombrar nada.
--
-- Uso:  mysql -u root -p < database/cpc_auth.sql
-- Para empezar de cero, descomenta la línea DROP DATABASE.
-- =====================================================================

-- DROP DATABASE IF EXISTS cpc_db;
CREATE DATABASE IF NOT EXISTS cpc_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cpc_db;
SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- Catálogos
-- ---------------------------------------------------------------------
CREATE TABLE roles (
  id_rol      TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo_rol  VARCHAR(20) NOT NULL,   -- valor que viaja en el JWT y usa el frontend
  nombre_rol  VARCHAR(50) NOT NULL,
  PRIMARY KEY (id_rol),
  UNIQUE KEY uq_roles_codigo (codigo_rol)
) ENGINE=InnoDB;

CREATE TABLE estados_usuario (
  id_estado_usuario  TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  descripcion_estado VARCHAR(30) NOT NULL,
  PRIMARY KEY (id_estado_usuario)
) ENGINE=InnoDB;

CREATE TABLE estados_colegio (
  id_estado_colegio  TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  descripcion_estado VARCHAR(30) NOT NULL,
  PRIMARY KEY (id_estado_colegio)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Colegios y cursos (el registro de estudiantes los necesita)
-- ---------------------------------------------------------------------
CREATE TABLE colegios (
  id_colegio              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre_colegio          VARCHAR(150) NOT NULL,
  correo_colegio          VARCHAR(150) NULL,
  tel_colegio             VARCHAR(20)  NOT NULL,
  direccion_colegio       VARCHAR(200) NOT NULL,
  num_estudiantes_colegio INT UNSIGNED NOT NULL DEFAULT 0,
  id_estado_colegio       TINYINT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (id_colegio),
  CONSTRAINT fk_colegios_estado
    FOREIGN KEY (id_estado_colegio) REFERENCES estados_colegio (id_estado_colegio)
) ENGINE=InnoDB;

CREATE TABLE curso (
  id_curso         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre_curso     VARCHAR(20) NOT NULL,          -- Ej: 11-A
  id_colegio_curso INT UNSIGNED NOT NULL,
  PRIMARY KEY (id_curso),
  UNIQUE KEY uq_curso_colegio (id_colegio_curso, nombre_curso),
  CONSTRAINT fk_curso_colegio
    FOREIGN KEY (id_colegio_curso) REFERENCES colegios (id_colegio)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Usuarios
-- contrasena_usuario guarda el hash argon2id, NUNCA la contraseña.
-- ---------------------------------------------------------------------
CREATE TABLE usuarios (
  id_usuario                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombres_usuario            VARCHAR(150) NOT NULL,
  correo_usuario             VARCHAR(150) NOT NULL,
  contrasena_usuario         VARCHAR(255) NOT NULL,
  telefono_usuario           VARCHAR(20)  NULL,
  tipo_documento_usuario     ENUM('CC','TI','CE','PA','RC') NOT NULL DEFAULT 'CC',
  numero_documento_usuario   VARCHAR(20)  NOT NULL,
  id_rol_usuario             TINYINT UNSIGNED NOT NULL DEFAULT 2,
  id_estado_usuario          TINYINT UNSIGNED NOT NULL DEFAULT 1,
  id_colegio_usuario         INT UNSIGNED NULL,
  id_curso_pertenece_usuario INT UNSIGNED NULL,
  fecha_registro_usuario     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_usuario),
  UNIQUE KEY uq_usuarios_correo (correo_usuario),
  UNIQUE KEY uq_usuarios_documento (tipo_documento_usuario, numero_documento_usuario),
  CONSTRAINT fk_usuarios_rol
    FOREIGN KEY (id_rol_usuario) REFERENCES roles (id_rol),
  CONSTRAINT fk_usuarios_estado
    FOREIGN KEY (id_estado_usuario) REFERENCES estados_usuario (id_estado_usuario),
  CONSTRAINT fk_usuarios_colegio
    FOREIGN KEY (id_colegio_usuario) REFERENCES colegios (id_colegio),
  CONSTRAINT fk_usuarios_curso
    FOREIGN KEY (id_curso_pertenece_usuario) REFERENCES curso (id_curso),
  -- colegio y curso van juntos o ninguno
  CONSTRAINT ck_usuarios_colegio_curso
    CHECK ((id_colegio_usuario IS NULL) = (id_curso_pertenece_usuario IS NULL))
) ENGINE=InnoDB;

-- =====================================================================
-- DATOS INICIALES (mismos IDs que simulation.json)
-- =====================================================================
INSERT INTO roles (id_rol, codigo_rol, nombre_rol) VALUES
  (1, 'admin',      'Administrador'),
  (2, 'cliente',    'Cliente'),
  (3, 'estudiante', 'Estudiante'),
  (4, 'empleado',   'Empleado');

INSERT INTO estados_usuario (id_estado_usuario, descripcion_estado) VALUES
  (1, 'Activo'),
  (2, 'Inactivo'),
  (3, 'Bloqueado');

INSERT INTO estados_colegio (id_estado_colegio, descripcion_estado) VALUES
  (1, 'Activo'),
  (2, 'Inactivo');

INSERT INTO colegios
  (id_colegio, nombre_colegio, correo_colegio, tel_colegio, direccion_colegio, num_estudiantes_colegio, id_estado_colegio)
VALUES
  (1, 'Colegio San José', 'contacto@colegiosanjose.edu.co', '6041234567', 'Calle 45 # 12-30, Medellín', 45, 1),
  (2, 'Institución Educativa Simón Bolívar', 'contacto@iesimonbolivar.edu.co', '6015678901', 'Carrera 30 # 24-15, Bogotá', 60, 1);

INSERT INTO curso (id_curso, nombre_curso, id_colegio_curso) VALUES
  (1, '11-A', 1),
  (2, '11-B', 1),
  (3, '11-A', 2),
  (4, '11-B', 2);

-- ---------------------------------------------------------------------
-- 4 usuarios de prueba, uno por rol.
-- Contraseña de los tres:  Cpc2026*Demo   (guardada como hash argon2id)
-- Para cambiarla:  npm run hash -- "NuevaClave123"
-- ---------------------------------------------------------------------
INSERT INTO usuarios
  (id_usuario, nombres_usuario, correo_usuario, contrasena_usuario, telefono_usuario,
   tipo_documento_usuario, numero_documento_usuario, id_rol_usuario, id_estado_usuario,
   id_colegio_usuario, id_curso_pertenece_usuario, fecha_registro_usuario)
VALUES
  -- ESTUDIANTE (plan de grado, Colegio San José 11-A)
  (1, 'Camila Andrea Restrepo', 'camila.restrepo@example.com',
   '$argon2id$v=19$m=65536,t=3,p=4$O9KXYfu0uKfznQmT4RxGAw$TnFVKPfIhVQ7BJNgJIJ0gJoV16W9hODHFcu89aKS9rc',
   '3011234561', 'TI', '1002345671', 3, 1, 1, 1, '2026-08-06 11:24:08'),
  -- CLIENTE
  (3, 'Mariana Isabel Cárdenas', 'mariana.cardenas@example.com',
   '$argon2id$v=19$m=65536,t=3,p=4$n1RKP9hgVWm4B0P3zUNFDw$Ti8aeojmGaKuktclzi/QmWNX+m1RhhMOsQg+sYDG7EM',
   '3011234563', 'CC', '1020456783', 2, 1, NULL, NULL, '2026-08-06 11:24:08'),
  -- ADMINISTRADOR
  (4, 'Diego Alejandro Peña', 'diego.pena@example.com',
   '$argon2id$v=19$m=65536,t=3,p=4$XyB5j4ofF6jM96vGXEZgJg$650tDJC2iZyAIDZyoLEYa96iwhQIjh43Lzl8YjF/8jQ',
   '3011234570', 'CC', '1020456790', 1, 1, NULL, NULL, '2026-08-06 11:24:08'),
  -- EMPLEADO (atiende cotizaciones, ventas, reservas y abonos)
  (5, 'Valentina Ríos Gómez', 'valentina.rios@example.com',
   '$argon2id$v=19$m=65536,t=3,p=4$gsbWxEbx01F2NzSn7WAGWA$ra6NoCzaCyNCrDTyY/L2u+Yy+8qyf2kFrFXETjBgfrY',
   '3011234575', 'CC', '1020456795', 4, 1, NULL, NULL, '2026-08-06 11:24:08');
