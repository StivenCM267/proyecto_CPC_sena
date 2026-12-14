-- =====================================================================
-- CPC - Caminantes por Colombia
-- Autenticación (registro / login / JWT) + catálogos del panel (Fases 1 a 5)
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
  PRIMARY KEY (id_estado_usuario),
  UNIQUE KEY uq_estados_usuario_desc (descripcion_estado)
) ENGINE=InnoDB;

CREATE TABLE estados_colegio (
  id_estado_colegio  TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  descripcion_estado VARCHAR(30) NOT NULL,
  PRIMARY KEY (id_estado_colegio),
  UNIQUE KEY uq_estados_colegio_desc (descripcion_estado)
) ENGINE=InnoDB;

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

CREATE TABLE codigos_descuento (
  id_codigo            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  codigo               VARCHAR(30) NOT NULL,          -- siempre en MAYÚSCULAS
  porcentaje_descuento DECIMAL(5,4) NOT NULL,         -- fracción: 0.1000 = 10 %
  estado_codigo        ENUM('activo','inactivo') NOT NULL DEFAULT 'activo',
  PRIMARY KEY (id_codigo),
  UNIQUE KEY uq_codigos_codigo (codigo),
  CONSTRAINT ck_codigos_porcentaje CHECK (porcentaje_descuento > 0 AND porcentaje_descuento <= 1)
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

-- ---------------------------------------------------------------------
-- Catálogo de servicios (Fase 2)
-- catalogo_items guarda lo común; cada tipo tiene su tabla de detalle (1 a 1).
-- El panel los ve "aplanados" con prefijo ext_ (ext_cupos_plan, ext_precio_noche_hotel...).
-- ---------------------------------------------------------------------
CREATE TABLE servicios_adicionales (
  id_servicio     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre_servicio VARCHAR(80) NOT NULL,
  PRIMARY KEY (id_servicio),
  UNIQUE KEY uq_servicios_adicionales_nombre (nombre_servicio)
) ENGINE=InnoDB;

CREATE TABLE catalogo_items (
  id_item             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  tipo_item           ENUM('PLAN','HOTEL','ACTIVIDAD','TRANSPORTE','EXTRA') NOT NULL,
  id_destino_item     INT UNSIGNED NULL,       -- los extras (seguros, etc.) no tienen destino
  nombre_item         VARCHAR(150) NOT NULL,
  descripcion_item    TEXT NULL,
  precio_base_item    DECIMAL(12,2) NOT NULL,
  unidad_venta_item   ENUM('unico','por_persona','por_noche','por_dia') NOT NULL DEFAULT 'unico',
  imagen_item         VARCHAR(255) NULL,
  estado_item         ENUM('activo','inactivo') NOT NULL DEFAULT 'activo',
  fecha_creacion_item DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_item),
  UNIQUE KEY uq_items_tipo_nombre (tipo_item, nombre_item),
  KEY idx_items_destino (id_destino_item),
  CONSTRAINT fk_items_destino FOREIGN KEY (id_destino_item) REFERENCES destinos (id_destino),
  CONSTRAINT ck_items_precio CHECK (precio_base_item >= 0)
) ENGINE=InnoDB;

CREATE TABLE items_plan (
  id_item                     INT UNSIGNED NOT NULL,
  duracion_dias_plan          SMALLINT UNSIGNED NOT NULL,
  cupos_plan                  INT UNSIGNED NOT NULL DEFAULT 0,
  medio_transporte_plan       VARCHAR(60) NOT NULL,
  alimentacion_plan           VARCHAR(100) NULL,
  id_hotel_incluido_plan      INT UNSIGNED NULL,   -- debe ser un item de tipo HOTEL
  id_transporte_incluido_plan INT UNSIGNED NULL,   -- debe ser un item de tipo TRANSPORTE
  galeria_plan                TEXT NULL,           -- una ruta por línea
  itinerario_plan             TEXT NULL,           -- un día por línea: Título | Descripción
  incluye_plan                TEXT NULL,           -- uno por línea
  no_incluye_plan             TEXT NULL,           -- uno por línea
  PRIMARY KEY (id_item),
  CONSTRAINT fk_plan_item FOREIGN KEY (id_item) REFERENCES catalogo_items (id_item) ON DELETE CASCADE,
  CONSTRAINT fk_plan_hotel FOREIGN KEY (id_hotel_incluido_plan) REFERENCES catalogo_items (id_item),
  CONSTRAINT fk_plan_transporte FOREIGN KEY (id_transporte_incluido_plan) REFERENCES catalogo_items (id_item),
  CONSTRAINT ck_plan_duracion CHECK (duracion_dias_plan >= 1)
) ENGINE=InnoDB;

-- Actividades incluidas en un plan (en el panel: "IDs de actividades", Ej: 5,4)
CREATE TABLE plan_actividades (
  id_plan      INT UNSIGNED NOT NULL,
  id_actividad INT UNSIGNED NOT NULL,        -- debe ser un item de tipo ACTIVIDAD
  orden        TINYINT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (id_plan, id_actividad),
  CONSTRAINT fk_planact_plan FOREIGN KEY (id_plan) REFERENCES catalogo_items (id_item) ON DELETE CASCADE,
  CONSTRAINT fk_planact_actividad FOREIGN KEY (id_actividad) REFERENCES catalogo_items (id_item)
) ENGINE=InnoDB;

CREATE TABLE items_hotel (
  id_item                   INT UNSIGNED NOT NULL,
  categoria_estrellas_hotel TINYINT UNSIGNED NOT NULL,
  precio_noche_hotel        DECIMAL(12,2) NOT NULL,
  precio_persona_hotel      DECIMAL(12,2) NULL,
  tipo_habitacion_hotel     VARCHAR(60) NOT NULL,
  ubicacion_hotel           VARCHAR(200) NULL,
  PRIMARY KEY (id_item),
  CONSTRAINT fk_hotel_item FOREIGN KEY (id_item) REFERENCES catalogo_items (id_item) ON DELETE CASCADE,
  CONSTRAINT ck_hotel_estrellas CHECK (categoria_estrellas_hotel BETWEEN 1 AND 5)
) ENGINE=InnoDB;

CREATE TABLE items_actividad (
  id_item            INT UNSIGNED NOT NULL,
  duracion_actividad VARCHAR(60) NOT NULL,
  video_actividad    VARCHAR(255) NULL,
  imagen_actividad   VARCHAR(255) NULL,
  PRIMARY KEY (id_item),
  CONSTRAINT fk_actividad_item FOREIGN KEY (id_item) REFERENCES catalogo_items (id_item) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE items_transporte (
  id_item                         INT UNSIGNED NOT NULL,
  tipo_transporte                 VARCHAR(60) NOT NULL,
  origen_transporte               VARCHAR(150) NULL,
  destino_transporte              VARCHAR(150) NULL,
  capacidad_pasajeros_transporte  SMALLINT UNSIGNED NULL,
  PRIMARY KEY (id_item),
  CONSTRAINT fk_transporte_item FOREIGN KEY (id_item) REFERENCES catalogo_items (id_item) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE items_extra (
  id_item             INT UNSIGNED NOT NULL,
  categoria_extra     VARCHAR(60) NOT NULL,
  detalle_extra       TEXT NULL,
  dias_vigencia_extra SMALLINT UNSIGNED NULL,
  PRIMARY KEY (id_item),
  CONSTRAINT fk_extra_item FOREIGN KEY (id_item) REFERENCES catalogo_items (id_item) ON DELETE CASCADE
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
  UNIQUE KEY uq_colegios_nombre (nombre_colegio),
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

-- Pagos aprobados por Mercado Pago que ya se convirtieron en abono (Fase 7).
-- payment_id_mp es UNIQUE: aunque el aviso llegue dos veces (regreso del cliente + webhook), el abono se crea UNA sola vez.
CREATE TABLE pagos_mercadopago (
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

CREATE TABLE boletas (
  id_boleta         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  num_boleta        VARCHAR(40) NOT NULL,                        -- siempre en MAYÚSCULAS
  id_usuario_boleta INT UNSIGNED NOT NULL,
  PRIMARY KEY (id_boleta),
  UNIQUE KEY uq_boletas_numero (num_boleta),
  CONSTRAINT fk_boletas_usuario FOREIGN KEY (id_usuario_boleta) REFERENCES usuarios (id_usuario)
) ENGINE=InnoDB;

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
  (5, 'Efectivo'),
  (6, 'Mercado Pago');

INSERT INTO codigos_descuento (id_codigo, codigo, porcentaje_descuento, estado_codigo) VALUES
  (1, 'PROM11', 0.1000, 'activo'),
  (2, 'CPC2026', 0.0500, 'activo');

INSERT INTO destinos (id_destino, nombre_destino, descripcion_destino, imagen_destino, estado_destino) VALUES
  (1, 'Cartagena de Indias, Bolívar', 'Ciudad amurallada patrimonio de la humanidad.', 'destinos/cartagena.jpg', 'activo'),
  (2, 'Guatapé, Antioquia', 'Pueblo colorido conocido por sus zócalos y su cercanía al embalse.', 'destinos/guatape.jpg', 'activo'),
  (3, 'San Andrés Isla', 'Mar de siete colores, playas de arena blanca y cultura raizal.', 'imagenes/sandres.webp', 'activo'),
  (4, 'Santa Marta y Sierra Nevada, Magdalena', 'Bahía histórica, playas del Tayrona y la montaña costera más alta del mundo.', 'imagenes/nevada.webp', 'activo'),
  (5, 'Eje Cafetero, Quindío', 'Paisaje cultural cafetero, fincas, cascadas y pueblos de montaña.', 'imagenes/cafetero.webp', 'activo');

-- ---------------------------------------------------------------------
-- Datos del catálogo de servicios (mismos IDs que simulation.json)
-- ---------------------------------------------------------------------
INSERT INTO servicios_adicionales (id_servicio, nombre_servicio) VALUES
  (1, 'Wifi'),
  (2, 'Desayuno incluido'),
  (3, 'Piscina'),
  (4, 'Parqueadero');

INSERT INTO catalogo_items (id_item, tipo_item, id_destino_item, nombre_item, descripcion_item, precio_base_item, unidad_venta_item, imagen_item, estado_item, fecha_creacion_item) VALUES
  (1, 'HOTEL', 1, 'Hotel Boutique Getsemaní', 'Hotel boutique dentro del barrio histórico de Getsemaní.', 180000, 'por_noche', 'imagenes/cartagena.jfif', 'activo', '2026-08-06 11:24:16'),
  (2, 'PLAN', 1, 'Cartagena Histórica', 'Tres días por la ciudad amurallada y el Castillo San Felipe.', 550000, 'por_persona', 'imagenes/cartagena.jfif', 'activo', '2026-08-06 11:24:16'),
  (3, 'ACTIVIDAD', 1, 'Tour Islas del Rosario', 'Excursión en lancha al archipiélago de Islas del Rosario.', 120000, 'por_persona', 'imagenes/excursion-opt.jpg', 'activo', '2026-08-06 11:24:16'),
  (4, 'ACTIVIDAD', 1, 'City Tour Cartagena', 'Recorrido guiado por el centro histórico amurallado.', 60000, 'por_persona', 'imagenes/cartagena.jfif', 'activo', '2026-08-06 11:24:16'),
  (5, 'ACTIVIDAD', 1, 'Visita a Barú', 'Día de playa en Barú con almuerzo típico.', 95000, 'por_persona', 'imagenes/playaspaci-opt.jpg', 'activo', '2026-08-06 11:24:16'),
  (6, 'EXTRA', NULL, 'Seguro de viaje básico', 'Cobertura médica básica para el viaje.', 45000, 'por_dia', NULL, 'activo', '2026-08-06 11:24:17'),
  (7, 'TRANSPORTE', 1, 'Traslado aeropuerto-hotel Cartagena', 'Transporte privado del aeropuerto al hotel.', 70000, 'unico', NULL, 'activo', '2026-08-06 11:24:17'),
  (8, 'PLAN', 1, 'Cartagena Playas y Barú', 'Cuatro días que combinan la ciudad amurallada con un día de playa en Barú.', 890000, 'por_persona', 'imagenes/playaspaci-opt.jpg', 'activo', '2026-11-01 09:00:00'),
  (9, 'HOTEL', 3, 'Hotel Isleño Frente al Mar', 'Hotel cómodo a pasos de la playa, con piscina y desayuno tipo buffet.', 210000, 'por_noche', 'imagenes/sandres.webp', 'activo', '2026-11-01 09:00:00'),
  (10, 'ACTIVIDAD', 3, 'Vuelta a la isla y Johnny Cay', 'Recorrido en lancha hasta el cayo con almuerzo típico y tiempo de playa.', 140000, 'por_persona', 'imagenes/poster-video3.jpg', 'activo', '2026-11-01 09:00:00'),
  (11, 'ACTIVIDAD', 3, 'Mar de siete colores y Acuario', 'Paseo por el mar de siete colores con snorkel y visita al Acuario natural.', 110000, 'por_persona', 'imagenes/sandres.webp', 'activo', '2026-11-01 09:00:00'),
  (12, 'TRANSPORTE', 3, 'Traslado aeropuerto-hotel San Andrés', 'Transporte privado del aeropuerto al hotel y regreso.', 50000, 'unico', NULL, 'activo', '2026-11-01 09:00:00'),
  (13, 'PLAN', 3, 'San Andrés Paraíso', 'Cinco días de playa, mar de siete colores y cayos en la isla más soñada del Caribe.', 1450000, 'por_persona', 'imagenes/sandres.webp', 'activo', '2026-11-01 09:00:00'),
  (14, 'HOTEL', 4, 'Hotel Bahía Santa Marta', 'Hotel con vista a la bahía, piscina y a pocos minutos de la playa.', 190000, 'por_noche', 'imagenes/nevada.webp', 'activo', '2026-11-01 09:00:00'),
  (15, 'ACTIVIDAD', 4, 'Parque Tayrona - Cabo San Juan', 'Caminata guiada entre selva y mar hasta las playas del parque.', 130000, 'por_persona', 'imagenes/sierra.jpg', 'activo', '2026-11-01 09:00:00'),
  (16, 'ACTIVIDAD', 4, 'Caminata Minca y cascadas', 'Ascenso por la Sierra Nevada con visita a cascadas y finca cafetera.', 95000, 'por_persona', 'imagenes/sierra.jpg', 'activo', '2026-11-01 09:00:00'),
  (17, 'TRANSPORTE', 4, 'Traslado aeropuerto-hotel Santa Marta', 'Transporte privado del aeropuerto al hotel y regreso.', 60000, 'unico', NULL, 'activo', '2026-11-01 09:00:00'),
  (18, 'PLAN', 4, 'Santa Marta y Sierra Nevada', 'Cuatro días entre el Tayrona, la bahía de Santa Marta y las montañas de Minca.', 980000, 'por_persona', 'imagenes/nevada.webp', 'activo', '2026-11-01 09:00:00'),
  (19, 'HOTEL', 5, 'Hotel Finca Cafetera', 'Finca-hotel entre cafetales, con terraza y vista a las montañas.', 170000, 'por_noche', 'imagenes/cafetero.webp', 'activo', '2026-11-01 09:00:00'),
  (20, 'ACTIVIDAD', 5, 'Tour del café y cata', 'Recorrido por la finca, proceso del grano y cata guiada.', 75000, 'por_persona', 'imagenes/cafetero.webp', 'activo', '2026-11-01 09:00:00'),
  (21, 'ACTIVIDAD', 5, 'Aventura en tirolina', 'Circuito de tirolinas con vistas al valle, equipo y guías certificados.', 85000, 'por_persona', 'imagenes/valores.webp', 'activo', '2026-11-01 09:00:00'),
  (22, 'TRANSPORTE', 5, 'Traslado aeropuerto Pereira - finca', 'Transporte privado desde el aeropuerto hasta el hotel y regreso.', 80000, 'unico', NULL, 'activo', '2026-11-01 09:00:00'),
  (23, 'PLAN', 5, 'Eje Cafetero Esencial', 'Tres días de montaña, café y aventura en el corazón del paisaje cafetero.', 760000, 'por_persona', 'imagenes/cafetero.webp', 'activo', '2026-11-01 09:00:00');

INSERT INTO items_hotel (id_item, categoria_estrellas_hotel, precio_noche_hotel, precio_persona_hotel, tipo_habitacion_hotel, ubicacion_hotel) VALUES
  (1, 4, 180000, 90000, 'Doble', 'Getsemaní, Cartagena, Bolívar'),
  (9, 4, 210000, 105000, 'Doble', 'Zona Centro, San Andrés Isla'),
  (14, 4, 190000, 95000, 'Doble', 'El Rodadero, Santa Marta'),
  (19, 4, 170000, 85000, 'Doble', 'Salento, Quindío');

INSERT INTO items_actividad (id_item, duracion_actividad, video_actividad, imagen_actividad) VALUES
  (3, 'Día completo', NULL, NULL),
  (4, '4 horas', NULL, NULL),
  (5, 'Día completo', NULL, NULL),
  (10, 'Día completo', NULL, NULL),
  (11, '5 horas', NULL, NULL),
  (15, 'Día completo', NULL, NULL),
  (16, '8 horas', NULL, NULL),
  (20, '4 horas', NULL, NULL),
  (21, '3 horas', NULL, NULL);

INSERT INTO items_transporte (id_item, tipo_transporte, origen_transporte, destino_transporte, capacidad_pasajeros_transporte) VALUES
  (7, 'Aeropuerto-hotel', 'Aeropuerto Rafael Núñez', 'Hotel en Cartagena', 4),
  (12, 'Aeropuerto-hotel', 'Aeropuerto Gustavo Rojas Pinilla', 'Hotel en San Andrés', 4),
  (17, 'Aeropuerto-hotel', 'Aeropuerto Simón Bolívar', 'Hotel en Santa Marta', 4),
  (22, 'Aeropuerto-hotel', 'Aeropuerto Matecaña', 'Hotel en Salento', 4);

INSERT INTO items_extra (id_item, categoria_extra, detalle_extra, dias_vigencia_extra) VALUES
  (6, 'seguro', 'Cobertura médica básica internacional', 3);

INSERT INTO items_plan (id_item, duracion_dias_plan, cupos_plan, medio_transporte_plan, alimentacion_plan, id_hotel_incluido_plan, id_transporte_incluido_plan, galeria_plan, itinerario_plan, incluye_plan, no_incluye_plan) VALUES
  (2, 3, 21, 'Avión', 'Desayuno incluido', 1, 7, 'imagenes/sostenible.webp\nimagenes/mision.webp\nimagenes/excursion-opt.jpg\nimagenes/cartagena.jfif', 'Llegada y Getsemaní | Traslado privado al hotel, check-in y paseo por el barrio de Getsemaní.\nCiudad amurallada | City tour guiado por el centro histórico y el Castillo San Felipe.\nDespedida | Desayuno, tiempo libre y traslado al aeropuerto.', 'Tiquetes aéreos (según ciudad de salida)\n2 noches en Hotel Boutique Getsemaní\nDesayunos\nCity tour guiado\nTraslados aeropuerto - hotel - aeropuerto', 'Gastos personales y propinas\nAlmuerzos y cenas\nSeguro de viaje (puedes agregarlo)'),
  (8, 4, 18, 'Avión + lancha', 'Desayuno incluido y almuerzo en Barú', 1, 7, 'imagenes/playaspaci-opt.jpg\nimagenes/poster-video3.jpg\nimagenes/sostenible.webp\nimagenes/mision.webp\nimagenes/cartagena.jfif', 'Llegada y Getsemaní | Traslado privado al hotel, check-in y recorrido libre por el barrio de Getsemaní al atardecer.\nCiudad amurallada | City tour guiado por el centro histórico, el Castillo San Felipe y las plazas coloniales.\nDía de playa en Barú | Salida en lancha, almuerzo frente al mar y tiempo libre para snorkel y descanso.\nDespedida | Desayuno, tiempo libre para compras y traslado al aeropuerto.', 'Tiquetes aéreos desde las principales ciudades (según salida)\n3 noches de alojamiento en Hotel Boutique Getsemaní\nDesayunos y almuerzo en Barú\nCity tour guiado\nVisita a Barú con lancha\nTraslados aeropuerto - hotel - aeropuerto\nAsistencia durante todo el viaje', 'Gastos personales y propinas\nComidas no indicadas en el programa\nSeguro de viaje (puedes agregarlo)'),
  (13, 5, 16, 'Avión', 'Desayuno incluido', 9, 12, 'imagenes/sandres.webp\nimagenes/poster-video3.jpg\nimagenes/playaspaci-opt.jpg', 'Bienvenidos a la isla | Llegada, traslado al hotel y tarde libre de playa.\nMar de siete colores | Paseo en lancha con snorkel y visita al Acuario natural.\nJohnny Cay | Día completo en el cayo con almuerzo típico y música raizal.\nDía libre | Descanso, compras en el centro y atardecer en la playa.\nRegreso | Desayuno y traslado al aeropuerto.', 'Tiquetes aéreos (según ciudad de salida)\n4 noches en Hotel Isleño Frente al Mar\nDesayunos\nPaseo mar de siete colores y Acuario\nDía en Johnny Cay con almuerzo\nTraslados aeropuerto - hotel - aeropuerto\nTarjeta de turismo y asistencia', 'Gastos personales\nAlmuerzos y cenas no indicados\nSeguro de viaje (puedes agregarlo)'),
  (18, 4, 20, 'Avión', 'Desayuno incluido', 14, 17, 'imagenes/nevada.webp\nimagenes/sierra.jpg\nimagenes/playaspaci-opt.jpg', 'Llegada a Santa Marta | Traslado al hotel y tarde libre en la bahía.\nParque Tayrona | Caminata guiada hasta Cabo San Juan y baño en el mar.\nMinca y cascadas | Ascenso a la Sierra Nevada, cascadas y degustación de café.\nDespedida | Desayuno y traslado al aeropuerto.', 'Tiquetes aéreos (según ciudad de salida)\n3 noches en Hotel Bahía Santa Marta\nDesayunos\nEntrada y guía al Parque Tayrona\nExcursión a Minca y cascadas\nTraslados aeropuerto - hotel - aeropuerto', 'Gastos personales\nAlmuerzos y cenas no indicados\nSeguro de viaje (puedes agregarlo)'),
  (23, 3, 24, 'Bus privado', 'Desayuno y almuerzo', 19, 22, 'imagenes/cafetero.webp\nimagenes/valores.webp', 'Llegada y Salento | Traslado a la finca, check-in y paseo por el pueblo.\nCafé y aventura | Tour del café con cata por la mañana y tirolinas en la tarde.\nDespedida | Desayuno, tiempo libre y traslado al aeropuerto.', 'Traslado privado desde Pereira\n2 noches en Hotel Finca Cafetera\nDesayunos y un almuerzo\nTour del café con cata\nCircuito de tirolinas\nGuía local y asistencia', 'Tiquetes aéreos\nGastos personales\nSeguro de viaje (puedes agregarlo)');

INSERT INTO plan_actividades (id_plan, id_actividad, orden) VALUES
  (2, 4, 1),
  (8, 5, 1),
  (8, 4, 2),
  (13, 10, 1),
  (13, 11, 2),
  (18, 15, 1),
  (18, 16, 2),
  (23, 20, 1),
  (23, 21, 2);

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
