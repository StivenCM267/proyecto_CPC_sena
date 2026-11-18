// Catálogo de servicios (catalogo_items): una tabla base + una tabla de detalle por tipo.
// Hacia el panel viaja "aplanado": columnas del detalle con prefijo ext_ (igual que la simulación).
const TIPOS = ["PLAN", "HOTEL", "ACTIVIDAD", "TRANSPORTE", "EXTRA"];

const BASE = {
  tipo_item: { tipo: "enum", etiqueta: "Tipo de servicio", valores: TIPOS, requerido: true },
  id_destino_item: { tipo: "fk", etiqueta: "Destino", nullable: true },
  nombre_item: { tipo: "texto", etiqueta: "Nombre", max: 150, requerido: true },
  descripcion_item: { tipo: "texto", etiqueta: "Descripción", max: 5000 },
  precio_base_item: { tipo: "decimal", etiqueta: "Precio base", min: 0, max: 9999999999, requerido: true },
  unidad_venta_item: {
    tipo: "enum", etiqueta: "Unidad de venta",
    valores: ["unico", "por_persona", "por_noche", "por_dia"], porDefecto: "unico"
  },
  imagen_item: { tipo: "texto", etiqueta: "Ruta de imagen", max: 255 },
  estado_item: { tipo: "enum", etiqueta: "Estado", valores: ["activo", "inactivo"], porDefecto: "activo" }
};

// Columnas de cada tabla de detalle (sin el prefijo ext_)
const SUBTIPOS = {
  PLAN: {
    tabla: "items_plan",
    campos: {
      duracion_dias_plan: { tipo: "entero", etiqueta: "Duración (días)", min: 1, max: 365, requerido: true },
      cupos_plan: { tipo: "entero", etiqueta: "Cupos disponibles", min: 0, max: 100000, requerido: true },
      medio_transporte_plan: { tipo: "texto", etiqueta: "Medio de transporte", max: 60, requerido: true },
      alimentacion_plan: { tipo: "texto", etiqueta: "Alimentación incluida", max: 100 },
      id_hotel_incluido_plan: { tipo: "fk", etiqueta: "Hotel incluido", nullable: true },
      id_transporte_incluido_plan: { tipo: "fk", etiqueta: "Transporte incluido", nullable: true },
      galeria_plan: { tipo: "texto", etiqueta: "Galería de fotos", max: 5000 },
      itinerario_plan: { tipo: "texto", etiqueta: "Itinerario", max: 5000 },
      incluye_plan: { tipo: "texto", etiqueta: "Qué incluye", max: 5000 },
      no_incluye_plan: { tipo: "texto", etiqueta: "Qué no incluye", max: 5000 }
    },
    // Va a la tabla plan_actividades, no a items_plan
    virtuales: {
      ids_actividades_plan: { tipo: "texto", etiqueta: "IDs de actividades", max: 100 }
    }
  },
  HOTEL: {
    tabla: "items_hotel",
    campos: {
      categoria_estrellas_hotel: { tipo: "entero", etiqueta: "Categoría (estrellas)", min: 1, max: 5, requerido: true },
      precio_noche_hotel: { tipo: "decimal", etiqueta: "Precio por noche", min: 0, max: 9999999999, requerido: true },
      precio_persona_hotel: { tipo: "decimal", etiqueta: "Precio por persona", min: 0, max: 9999999999 },
      tipo_habitacion_hotel: { tipo: "texto", etiqueta: "Tipo de habitación", max: 60, requerido: true },
      ubicacion_hotel: { tipo: "texto", etiqueta: "Ubicación", max: 200 }
    }
  },
  ACTIVIDAD: {
    tabla: "items_actividad",
    campos: {
      duracion_actividad: { tipo: "texto", etiqueta: "Duración", max: 60, requerido: true },
      video_actividad: { tipo: "texto", etiqueta: "Video", max: 255 },
      imagen_actividad: { tipo: "texto", etiqueta: "Imagen", max: 255 }
    }
  },
  TRANSPORTE: {
    tabla: "items_transporte",
    campos: {
      tipo_transporte: { tipo: "texto", etiqueta: "Tipo de transporte", max: 60, requerido: true },
      origen_transporte: { tipo: "texto", etiqueta: "Origen", max: 150 },
      destino_transporte: { tipo: "texto", etiqueta: "Destino", max: 150 },
      capacidad_pasajeros_transporte: { tipo: "entero", etiqueta: "Capacidad de pasajeros", min: 1, max: 1000 }
    }
  },
  EXTRA: {
    tabla: "items_extra",
    campos: {
      categoria_extra: { tipo: "texto", etiqueta: "Categoría", max: 60, requerido: true },
      detalle_extra: { tipo: "texto", etiqueta: "Detalle", max: 5000 },
      dias_vigencia_extra: { tipo: "entero", etiqueta: "Días de vigencia", min: 0, max: 3650 }
    }
  }
};

// Un plan solo puede incluir un hotel de tipo HOTEL, un transporte de tipo TRANSPORTE
// y actividades de tipo ACTIVIDAD (la BD no puede forzar el tipo; lo valida el servicio).
const REFERENCIAS_PLAN = {
  id_hotel_incluido_plan: { tipo: "HOTEL", etiqueta: "El hotel incluido" },
  id_transporte_incluido_plan: { tipo: "TRANSPORTE", etiqueta: "El transporte incluido" }
};

module.exports = { TIPOS, BASE, SUBTIPOS, REFERENCIAS_PLAN };
