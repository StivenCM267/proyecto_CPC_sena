// Componentes reutilizables de OpenAPI: seguridad, respuestas de error y esquemas.
// Los cuerpos de las peticiones salen de los esquemas Zod REALES del backend (ver conversor.js).
const auth = require("../auth/auth.schema");
const usuarios = require("../admin/usuarios.schema");
const cotizaciones = require("../cotizaciones/cotizaciones.schema");
const ventas = require("../ventas/ventas.schema");
const pagos = require("../pagos/pagos.schema");
const contacto = require("../contacto/contacto.schema");
const { CATALOGOS } = require("../catalogos/catalogos.config");
const { BASE, SUBTIPOS } = require("../catalogos/servicios.config");
const { PREFIJO } = require("../catalogos/servicios.schema");
const { desdeZod, esquemaDeCampos } = require("./conversor");
const { ref } = require("./ayudas");

const ROLES = ["admin", "empleado", "cliente", "estudiante"];
const mensajeError = (ejemplo) => ({ "application/json": { schema: ref("Mensaje"), example: { mensaje: ejemplo } } });

const securitySchemes = {
  bearerAuth: {
    type: "http",
    scheme: "bearer",
    bearerFormat: "JWT",
    description:
      "Token que entrega `POST /auth/login`. Se envía en la cabecera `Authorization: Bearer <token>`. Dura 2 horas."
  }
};

const responses = {
  Invalido: {
    description: "Datos inválidos: no pasaron la validación (Zod) o incumplen una regla.",
    content: {
      "application/json": {
        schema: ref("ErrorValidacion"),
        example: { mensaje: "Correo electrónico inválido", errores: { correo: ["Correo electrónico inválido"] } }
      }
    }
  },
  NoAutenticado: { description: "Falta el token, es inválido o venció (o el usuario ya no está activo).", content: mensajeError("Token de autenticación requerido") },
  SinPermiso: { description: "Tienes sesión, pero tu rol no puede realizar esta acción.", content: mensajeError("No tienes permisos para realizar esta acción") },
  NoEncontrado: { description: "El recurso no existe.", content: mensajeError("Recurso no encontrado") },
  Conflicto: { description: "Conflicto con el estado actual (duplicado, sin cupos, venta con abonos...).", content: mensajeError("El correo ya está registrado") },
  DemasiadosIntentos: { description: "Se superó el límite de intentos. Espera unos minutos.", content: mensajeError("Demasiados intentos. Espera unos minutos e inténtalo de nuevo.") },
  ErrorServidor: { description: "Error interno (el detalle solo queda en la consola del servidor).", content: mensajeError("Error interno del servidor") }
};

const fecha = { type: "string", format: "date-time", example: "2026-11-30T14:03:21.000Z" };
const linea = {
  type: "object",
  properties: {
    id: { type: "integer", description: "id del servicio (catalogo_items)" },
    name: { type: "string" }, type: { type: "string", enum: ["PLAN", "HOTEL", "ACTIVIDAD", "TRANSPORTE", "EXTRA"] },
    quantity: { type: "integer" }, price: { type: "number", description: "Precio unitario tomado de la base de datos" },
    discount: { type: "number" }, total: { type: "number" }, note: { type: "string" }, destination: { type: "integer", nullable: true }
  }
};
const totales = {
  type: "object",
  properties: { subtotal: { type: "number" }, discount: { type: "number" }, tax: { type: "number", description: "IVA (5 %) sobre subtotal − descuento" }, total: { type: "number" } }
};

// --- Servicios del catálogo (catalogo_items): campos base + detalle según el tipo, con prefijo "ext_" ---
const serviciosCrear = {};
for (const tipo of Object.keys(SUBTIPOS)) {
  const sub = SUBTIPOS[tipo];
  const base = esquemaDeCampos(BASE, { crear: true });
  const detalle = esquemaDeCampos({ ...sub.campos, ...(sub.virtuales || {}) }, { crear: true, prefijo: PREFIJO });
  base.properties.tipo_item = { type: "string", enum: [tipo], description: "Tipo de servicio" };
  serviciosCrear["ServicioCrear_" + tipo] = {
    type: "object",
    description: `Crear un servicio de tipo **${tipo}**.`,
    properties: { ...base.properties, ...detalle.properties },
    required: [...new Set([...(base.required || []), ...(detalle.required || [])])]
  };
}
const todosLosCamposServicio = { ...esquemaDeCampos(BASE, { crear: false }).properties };
for (const sub of Object.values(SUBTIPOS))
  Object.assign(todosLosCamposServicio, esquemaDeCampos({ ...sub.campos, ...(sub.virtuales || {}) }, { crear: false, prefijo: PREFIJO }).properties);

// --- Secciones del CRUD genérico: un esquema por sección, generado de catalogos.config.js ---
const catalogos = {};
for (const [nombre, cfg] of Object.entries(CATALOGOS)) {
  const esquema = esquemaDeCampos(cfg.campos, { crear: true });
  catalogos["Catalogo_" + nombre] = { ...esquema, description: `Campos de la sección **${nombre}** (${cfg.singular}).` };
}

const schemas = {
  Mensaje: { type: "object", properties: { mensaje: { type: "string" } }, required: ["mensaje"] },
  ErrorValidacion: {
    type: "object",
    properties: {
      mensaje: { type: "string", description: "El primer error, listo para mostrar al usuario" },
      errores: { type: "object", additionalProperties: { type: "array", items: { type: "string" } }, description: "Errores por campo" }
    },
    required: ["mensaje"]
  },
  Ok: { type: "object", properties: { ok: { type: "boolean", example: true } } },
  OkConId: { type: "object", properties: { ok: { type: "boolean", example: true }, id: { type: "integer" } } },

  Permisos: {
    type: "object",
    description: "Matriz de permisos del rol: sección → acciones permitidas. Vacía para cliente y estudiante.",
    additionalProperties: { type: "array", items: { type: "string", enum: ["ver", "crear", "editar"] } },
    example: { usuarios: ["ver", "crear", "editar"], ventas: ["ver", "editar"] }
  },
  Usuario: {
    type: "object",
    description: "Datos públicos del usuario (nunca incluye la contraseña ni su hash).",
    properties: {
      id: { type: "integer" }, nombre: { type: "string" }, correo: { type: "string", format: "email" },
      telefono: { type: "string", nullable: true }, rol: { type: "string", enum: ROLES },
      tipoDocumento: { type: "string", enum: ["CC", "TI", "CE", "PA", "RC"] }, numeroDocumento: { type: "string" },
      idColegio: { type: "integer", nullable: true }, idCurso: { type: "integer", nullable: true },
      fechaRegistro: fecha, permisos: ref("Permisos")
    }
  },
  UsuarioPanel: {
    type: "object",
    properties: {
      id: { type: "integer" }, nombre: { type: "string" }, correo: { type: "string", format: "email" }, telefono: { type: "string", nullable: true },
      tipoDocumento: { type: "string" }, numeroDocumento: { type: "string" }, idRol: { type: "integer" }, rol: { type: "string", enum: ROLES },
      idEstado: { type: "integer", description: "1 = activo" }, idColegio: { type: "integer", nullable: true }, idCurso: { type: "integer", nullable: true }, fechaRegistro: fecha
    }
  },
  RespuestaSesion: { type: "object", properties: { mensaje: { type: "string" }, token: { type: "string", description: "JWT firmado (HS256), vence en 2 horas" }, usuario: ref("Usuario") } },
  RespuestaUsuario: { type: "object", properties: { mensaje: { type: "string" }, usuario: ref("Usuario") } },

  // Cuerpos de las peticiones: generados desde los esquemas Zod reales
  Registro: desdeZod(auth.registroSchema),
  Login: desdeZod(auth.loginSchema),
  PerfilEditar: desdeZod(auth.perfilSchema),
  CambioPassword: desdeZod(auth.passwordSchema),
  OlvidePassword: desdeZod(auth.olvidePasswordSchema),
  RestablecerPassword: desdeZod(auth.restablecerSchema),
  UsuarioCrear: desdeZod(usuarios.crearSchema),
  UsuarioEditar: desdeZod(usuarios.editarSchema),
  CalcularCotizacion: desdeZod(cotizaciones.calcularSchema),
  GuardarCotizacion: desdeZod(ventas.guardarCotizacionSchema),
  Reservar: {
    ...desdeZod(ventas.reservarSchema),
    description: "Manda **o** `items` (servicios elegidos) **o** `cotizacionId` (una cotización guardada). Nunca precios ni totales: el servidor los calcula."
  },
  Abono: desdeZod(ventas.abonoSchema),
  LineaAgregar: desdeZod(ventas.agregarLineaSchema),
  LineaEditar: desdeZod(ventas.editarLineaSchema),
  Boleta: desdeZod(ventas.boletaSchema),
  PreferenciaMercadoPago: desdeZod(pagos.preferenciaSchema),
  ConfirmarPagoMercadoPago: desdeZod(pagos.confirmarSchema),
  Contacto: desdeZod(contacto.contactoSchema),
  Newsletter: desdeZod(contacto.newsletterSchema),

  // Respuestas de cotizaciones y ventas
  Linea: linea,
  Totales: totales,
  CalculoCotizacion: {
    type: "object",
    properties: {
      items: { type: "array", items: linea }, subtotal: { type: "number" }, discount: { type: "number" }, tax: { type: "number" },
      total: { type: "number" }, code: { type: "string", description: "Código aplicado (vacío si no hay)" },
      rate: { type: "number", description: "Porcentaje de descuento (0.10 = 10 %)" }, taxRate: { type: "number", example: 0.05 }
    }
  },
  CotizacionGuardada: {
    type: "object",
    properties: { id: { type: "integer" }, total: { type: "number" }, items: { type: "array", items: linea }, pricing: totales, kind: { type: "string", example: "quote" }, status: { type: "string", example: "pendiente" }, payments: { type: "array", items: { type: "object" } } }
  },
  VentaReservada: {
    type: "object",
    properties: {
      id: { type: "integer" }, user_id: { type: "integer" }, date: { type: "string", format: "date", description: "Fecha del viaje" }, created_at: { type: "string" },
      total: { type: "number" }, items: { type: "array", items: linea },
      status: { type: "string", enum: ["pendiente", "parcial", "pagado", "cancelado"], description: "Se calcula solo a partir de los abonos" },
      pricing: {
        allOf: [totales, { type: "object", properties: { paymentPreference: { type: "object", properties: { mode: { type: "string", enum: ["despues", "abono", "total"] }, method: { type: "string" }, requestedAmount: { type: "number" } } } } }]
      },
      payments: { type: "array", items: { type: "object" } }, kind: { type: "string", example: "booking" }
    }
  },
  EnlaceMercadoPago: {
    type: "object",
    properties: {
      ventaId: { type: "integer" }, modo: { type: "string", enum: ["abono", "saldo"] },
      monto: { type: "number", description: "Pesos (COP) que se cobrarán, calculados por el servidor" },
      preferenciaId: { type: "string" }, urlPago: { type: "string", description: "Enlace del checkout de Mercado Pago: el navegador debe ir allí" }
    }
  },
  ResultadoPagoMercadoPago: {
    type: "object",
    properties: {
      ventaId: { type: "integer" }, paymentId: { type: "string" },
      estado: { type: "string", description: "Estado del pago en Mercado Pago: approved, pending, in_process, rejected..." },
      detalle: { type: "string" }, monto: { type: "number" },
      aplicado: { type: "boolean", description: "true si ESTA llamada registró el abono" },
      yaRegistrado: { type: "boolean", description: "true si el pago ya se había registrado antes (no se duplica)" },
      saldo: { type: "number", description: "Lo que falta por pagar de la reserva" },
      estadoVenta: { type: "string", enum: ["pendiente", "parcial", "pagada", "cancelada"] }
    }
  },
  Portal: {
    type: "object",
    description: "Todo lo del usuario en un solo llamado. Cada cliente ve únicamente lo suyo; el personal ve lo necesario para atender.",
    properties: Object.fromEntries(
      ["cotizaciones", "detalles_ventas", "ventas", "reservas", "abonos", "boletas", "destinos", "colegios", "curso", "metodos_pagos", "estados_ventas", "estados_usuario", "catalogo_items"]
        .map((k) => [k, { type: "array", items: { type: "object", additionalProperties: true } }])
    ),
    additionalProperties: true
  },
  CatalogoPublico: {
    type: "object",
    description: "Lo que necesita el sitio público. **No** incluye los códigos de descuento.",
    properties: Object.fromEntries(
      ["destinos", "colegios", "curso", "estados_ventas", "metodos_pagos", "catalogo_items"].map((k) => [k, { type: "array", items: { type: "object", additionalProperties: true } }])
    )
  },
  Registros: { type: "object", properties: { registros: { type: "array", items: { type: "object", additionalProperties: true } } } },
  RegistroGuardado: { type: "object", properties: { mensaje: { type: "string" }, registro: { type: "object", additionalProperties: true } } },
  ServicioEditar: {
    type: "object",
    description: "Edición parcial: manda solo lo que cambia. Los campos `ext_*` son los del detalle según el tipo del servicio (el tipo no se puede cambiar).",
    properties: todosLosCamposServicio
  },
  ...serviciosCrear,
  ...catalogos
};

module.exports = { securitySchemes, responses, schemas, SECCIONES: Object.keys(CATALOGOS), TIPOS_SERVICIO: Object.keys(SUBTIPOS) };
