// Panel de administración: usuarios, catálogos, servicios y ajustes de ventas. Todo exige sesión y un rol con permiso.
const { ref, respuesta, SESION, cuerpo, ok, parametroId, permiso, rolesCon } = require("../ayudas");
const { SECCIONES, TIPOS_SERVICIO } = require("./../componentes");

const noAutorizado = { 401: respuesta("NoAutenticado"), 403: respuesta("SinPermiso") };
const ROLES_ID = "Ids de rol: `1` administrador · `2` cliente · `3` estudiante · `4` empleado.";

// Tabla de quién puede qué en cada sección, leída de la matriz real de permisos
const tablaSecciones = () =>
  "| Sección | Ver | Crear | Editar |\n|---|---|---|---|\n" +
  SECCIONES.map((s) => `| \`${s}\` | ${rolesCon(s, "ver").join(", ") || "—"} | ${rolesCon(s, "crear").join(", ") || "—"} | ${rolesCon(s, "editar").join(", ") || "—"} |`).join("\n");

const seccionParam = {
  name: "seccion", in: "path", required: true, schema: { type: "string", enum: SECCIONES },
  description: "Sección del catálogo. Sale de una **lista blanca**: un nombre inventado responde `404`."
};
const cuerpoSeccion = (descripcion) => ({
  required: true, description: descripcion,
  content: {
    "application/json": {
      schema: { oneOf: SECCIONES.map((s) => ref("Catalogo_" + s)) },
      example: { nombre_destino: "Eje Cafetero", descripcion_destino: "Paisaje cultural cafetero", estado_destino: "activo" }
    }
  }
});

module.exports = () => ({
  "/admin/usuarios": {
    get: {
      tags: ["Usuarios (panel)"], summary: "Listar usuarios y roles", operationId: "usuariosListar", security: SESION,
      description: "Ningún usuario trae su contraseña ni su hash." + permiso("usuarios", "ver"),
      responses: {
        200: ok("Usuarios y roles", { type: "object", properties: { usuarios: { type: "array", items: ref("UsuarioPanel") }, roles: { type: "array", items: { type: "object", properties: { id: { type: "integer" }, codigo: { type: "string" }, nombre: { type: "string" } } } } } }),
        ...noAutorizado
      }
    },
    post: {
      tags: ["Usuarios (panel)"], summary: "Crear un usuario (cualquier rol)", operationId: "usuariosCrear", security: SESION,
      description: "Es la **única forma** de crear administradores y empleados. " + ROLES_ID + permiso("usuarios", "crear"),
      requestBody: cuerpo(ref("UsuarioCrear"), { nombre: "Pedro Empleado", correo: "pedro.empleado@example.com", idRol: 4, tipoDocumento: "CC", numeroDocumento: "778899", telefono: "3000000000", password: "Cpc2026*Demo" }),
      responses: { 201: ok("Usuario creado", { type: "object", properties: { mensaje: { type: "string" }, usuario: ref("UsuarioPanel") } }), 400: respuesta("Invalido"), 409: respuesta("Conflicto"), ...noAutorizado }
    }
  },
  "/admin/usuarios/directorio": {
    get: {
      tags: ["Usuarios (panel)"], summary: "Directorio de nombres (para mostrar compradores)", operationId: "usuariosDirectorio", security: SESION,
      description: "Solo `id`, `nombre`, `correo` y `idEstado`, para que el personal vea quién compró en cada venta." + permiso("directorio", "ver"),
      responses: { 200: ok("Directorio", { type: "object", properties: { usuarios: { type: "array", items: { type: "object", properties: { id: { type: "integer" }, nombre: { type: "string" }, correo: { type: "string" }, idEstado: { type: "integer" } } } } } }), ...noAutorizado }
    }
  },
  "/admin/usuarios/{id}": {
    patch: {
      tags: ["Usuarios (panel)"], summary: "Editar un usuario", operationId: "usuariosEditar", security: SESION, parameters: [parametroId("id", "Id del usuario")],
      description: "Un administrador **no puede cambiarse su propio rol** (así siempre queda al menos uno). " + ROLES_ID + permiso("usuarios", "editar"),
      requestBody: cuerpo(ref("UsuarioEditar"), { nombre: "Valentina Ríos", correo: "valentina.rios@example.com", idRol: 4 }),
      responses: { 200: ok("Usuario actualizado", { type: "object", properties: { mensaje: { type: "string" }, usuario: ref("UsuarioPanel") } }), 400: respuesta("Invalido"), 404: respuesta("NoEncontrado"), 409: respuesta("Conflicto"), ...noAutorizado }
    }
  },

  "/admin/uploads/firma": {
    post: {
      tags: ["Servicios (panel)"], summary: "Firma para subir una imagen a Cloudinary", operationId: "imagenFirma", security: SESION,
      description: "El panel pide esta firma y con ella sube la imagen **directo a Cloudinary** (`uploadUrl`); la API nunca recibe el archivo. La firma restringe la carpeta y los formatos (jpg, jpeg, png, webp) y caduca a los pocos minutos. `503` si el backend no tiene las variables `CLOUDINARY_*`." + permiso("catalogo_items", "editar"),
      responses: {
        200: ok("Datos firmados para subir una imagen", { type: "object", properties: { cloudName: { type: "string" }, apiKey: { type: "string" }, timestamp: { type: "integer" }, folder: { type: "string" }, allowedFormats: { type: "string" }, maxMb: { type: "integer" }, signature: { type: "string" }, uploadUrl: { type: "string" } } }),
        503: { description: "Cloudinary no está configurado en el backend.", content: { "application/json": { schema: ref("Mensaje"), example: { mensaje: "La subida de imágenes no está configurada (faltan las variables CLOUDINARY_* en el backend)" } } } },
        ...noAutorizado
      }
    }
  },
  "/admin/catalogos": {
    get: {
      tags: ["Catálogos (panel)"], summary: "Modelo completo para el panel", operationId: "catalogosTodo", security: SESION,
      description: "Devuelve todas las tablas que el rol puede **ver** (catálogos, servicios, ventas, cotizaciones...). El empleado recibe menos secciones que el administrador." + permiso("referencias", "ver"),
      responses: { 200: ok("Tablas visibles para el rol", { type: "object", additionalProperties: { type: "array", items: { type: "object", additionalProperties: true } } }), ...noAutorizado }
    }
  },
  "/admin/catalogos/catalogo_items": {
    get: {
      tags: ["Servicios (panel)"], summary: "Listar servicios (con su detalle por tipo)", operationId: "serviciosListar", security: SESION,
      description: "Cada servicio trae los campos base y los del detalle de su tipo con prefijo `ext_` (por ejemplo `ext_cupos_plan`)." + permiso("catalogo_items", "ver"),
      responses: { 200: ok("Servicios", ref("Registros")), ...noAutorizado }
    },
    post: {
      tags: ["Servicios (panel)"], summary: "Crear un servicio", operationId: "serviciosCrear", security: SESION,
      description: `El \`tipo_item\` (${TIPOS_SERVICIO.join(", ")}) decide qué campos \`ext_*\` se exigen.` + permiso("catalogo_items", "crear"),
      requestBody: {
        required: true,
        content: { "application/json": { schema: { oneOf: TIPOS_SERVICIO.map((t) => ref("ServicioCrear_" + t)), discriminator: { propertyName: "tipo_item", mapping: Object.fromEntries(TIPOS_SERVICIO.map((t) => [t, `#/components/schemas/ServicioCrear_${t}`])) } },
          example: { tipo_item: "EXTRA", nombre_item: "Seguro de viaje premium", precio_base_item: 90000, ext_categoria_extra: "Seguros", ext_detalle_extra: "Cobertura internacional", ext_dias_vigencia_extra: 30 } } }
      },
      responses: { 201: ok("Servicio creado", ref("RegistroGuardado")), 400: respuesta("Invalido"), 409: respuesta("Conflicto"), ...noAutorizado }
    }
  },
  "/admin/catalogos/catalogo_items/{id}": {
    patch: {
      tags: ["Servicios (panel)"], summary: "Editar un servicio", operationId: "serviciosEditar", security: SESION, parameters: [parametroId("id", "Id del servicio")],
      description: "Edición parcial. Nada se elimina: para retirar un servicio de la venta se cambia `estado_item` a `inactivo`." + permiso("catalogo_items", "editar"),
      requestBody: cuerpo(ref("ServicioEditar"), { precio_base_item: 600000, estado_item: "activo" }),
      responses: { 200: ok("Servicio actualizado", ref("RegistroGuardado")), 400: respuesta("Invalido"), 404: respuesta("NoEncontrado"), ...noAutorizado }
    }
  },
  "/admin/catalogos/{seccion}": {
    get: {
      tags: ["Catálogos (panel)"], summary: "Listar los registros de una sección", operationId: "catalogoListar", security: SESION, parameters: [seccionParam],
      description: "CRUD genérico sobre una **lista blanca** de secciones. No existe `DELETE`: lo que tiene historial se inactiva con un estado.\n\n**Quién puede qué (leído de la matriz de permisos):**\n\n" + tablaSecciones(),
      responses: { 200: ok("Registros de la sección", ref("Registros")), 404: respuesta("NoEncontrado"), ...noAutorizado }
    },
    post: {
      tags: ["Catálogos (panel)"], summary: "Crear un registro en una sección", operationId: "catalogoCrear", security: SESION, parameters: [seccionParam],
      description: "Los campos dependen de la sección (ver los esquemas `Catalogo_<sección>`). Los nombres de tabla y de columna **nunca** vienen del cliente.",
      requestBody: cuerpoSeccion("Campos de la sección indicada en la ruta"),
      responses: { 201: ok("Registro creado", ref("RegistroGuardado")), 400: respuesta("Invalido"), 404: respuesta("NoEncontrado"), 409: respuesta("Conflicto"), ...noAutorizado }
    }
  },
  "/admin/catalogos/{seccion}/{id}": {
    patch: {
      tags: ["Catálogos (panel)"], summary: "Editar un registro de una sección", operationId: "catalogoEditar", security: SESION, parameters: [seccionParam, parametroId("id", "Id del registro")],
      description: "Edición parcial: manda solo los campos que cambian.",
      requestBody: cuerpoSeccion("Solo los campos que cambian"),
      responses: { 200: ok("Registro actualizado", ref("RegistroGuardado")), 400: respuesta("Invalido"), 404: respuesta("NoEncontrado"), 409: respuesta("Conflicto"), ...noAutorizado }
    }
  },

  "/admin/ventas/{id}/abonos": {
    post: {
      tags: ["Abonos y ajustes (panel)"], summary: "Registrar un abono", operationId: "abonoRegistrar", security: SESION, parameters: [parametroId("id", "Id de la venta")],
      description:
        "El valor debe ser mayor que cero y **la suma de abonos nunca puede superar el total** (`400` con el saldo pendiente). No se abona a una venta cancelada (`409`). " +
        "El estado de la venta **se calcula solo**: Pendiente → Parcial → Pagado. Los abonos no se editan ni se borran." + permiso("abonos", "crear"),
      requestBody: cuerpo(ref("Abono"), { valor_abono: 300000, fecha_abono: "2026-11-28" }),
      responses: { 201: ok("Abono registrado", ref("OkConId")), 400: respuesta("Invalido"), 404: respuesta("NoEncontrado"), 409: respuesta("Conflicto"), ...noAutorizado }
    }
  },
  "/admin/ventas/{id}/lineas": {
    post: {
      tags: ["Abonos y ajustes (panel)"], summary: "Agregar un servicio a una venta", operationId: "lineaAgregar", security: SESION, parameters: [parametroId("id", "Id de la venta")],
      description: "Recalcula totales, cupos y estado. **Solo un administrador** puede enviar `price` o `discount` (`403` para el empleado)." + permiso("ventas", "editar"),
      requestBody: cuerpo(ref("LineaAgregar"), { id: 6, quantity: 1 }),
      responses: { 201: ok("Servicio agregado", ref("Ok")), 400: respuesta("Invalido"), 404: respuesta("NoEncontrado"), 409: respuesta("Conflicto"), ...noAutorizado }
    }
  },
  "/admin/ventas/{id}/lineas/{idDetalle}": {
    patch: {
      tags: ["Abonos y ajustes (panel)"], summary: "Editar una línea de la venta", operationId: "lineaEditar", security: SESION, parameters: [parametroId("id", "Id de la venta"), parametroId("idDetalle", "Id del detalle (línea)")],
      description: "Cambia cantidad, nota, y —solo el administrador— precio o descuento. El total nunca puede quedar por debajo de lo ya abonado." + permiso("ventas", "editar"),
      requestBody: cuerpo(ref("LineaEditar"), { quantity: 3 }),
      responses: { 200: ok("Línea actualizada", ref("Ok")), 400: respuesta("Invalido"), 404: respuesta("NoEncontrado"), 409: respuesta("Conflicto"), ...noAutorizado }
    },
    delete: {
      tags: ["Abonos y ajustes (panel)"], summary: "Quitar una línea de la venta", operationId: "lineaQuitar", security: SESION, parameters: [parametroId("id", "Id de la venta"), parametroId("idDetalle", "Id del detalle (línea)")],
      description: "Es el **único `DELETE`** de la API. Si se quita el último servicio y no hay abonos, la venta se cancela; si hay abonos, `409`." + permiso("ventas", "editar"),
      responses: { 200: ok("Línea quitada", ref("Ok")), 404: respuesta("NoEncontrado"), 409: respuesta("Conflicto"), ...noAutorizado }
    }
  }
});
