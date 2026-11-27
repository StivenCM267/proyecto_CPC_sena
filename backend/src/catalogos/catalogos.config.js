// Lista blanca de catálogos que el panel puede administrar con el CRUD genérico.
// Solo lo que está aquí se puede leer o escribir: nombres de tabla y columnas
// NUNCA vienen del cliente. Los campos se llaman igual que las columnas de la BD
// (y que las filas que usa el panel), así no hay capa de traducción.
//
// seccion  = nombre en la matriz de permisos (config/permisos.js)
// referencia = tabla de consulta que el personal del panel necesita leer para
//              mostrar etiquetas (estados, métodos de pago) aunque no la administre.
//
// tipos de campo: texto | email | entero | fk | enum
const CATALOGOS = {
  destinos: {
    tabla: "destinos",
    pk: "id_destino",
    singular: "destino",
    duplicado: "Ya existe un destino con ese nombre",
    campos: {
      nombre_destino: { tipo: "texto", etiqueta: "Nombre del destino", max: 150, requerido: true },
      descripcion_destino: { tipo: "texto", etiqueta: "Descripción", max: 2000, requerido: true },
      imagen_destino: { tipo: "texto", etiqueta: "Ruta de imagen", max: 255 },
      estado_destino: { tipo: "enum", etiqueta: "Estado", valores: ["activo", "inactivo"], porDefecto: "activo" }
    }
  },
  colegios: {
    tabla: "colegios",
    pk: "id_colegio",
    singular: "colegio",
    duplicado: "Ya existe un colegio con ese nombre",
    campos: {
      nombre_colegio: { tipo: "texto", etiqueta: "Nombre del colegio", max: 150, requerido: true },
      correo_colegio: { tipo: "email", etiqueta: "Correo de contacto", max: 150 },
      tel_colegio: { tipo: "texto", etiqueta: "Teléfono", max: 20, requerido: true },
      direccion_colegio: { tipo: "texto", etiqueta: "Dirección", max: 200, requerido: true },
      num_estudiantes_colegio: { tipo: "entero", etiqueta: "N.º de estudiantes", min: 0, max: 100000, requerido: true },
      id_estado_colegio: { tipo: "fk", etiqueta: "Estado", porDefecto: 1 }
    }
  },
  curso: {
    tabla: "curso",
    pk: "id_curso",
    singular: "curso",
    duplicado: "Ese colegio ya tiene un curso con ese nombre",
    campos: {
      nombre_curso: { tipo: "texto", etiqueta: "Nombre del curso", max: 20, requerido: true },
      id_colegio_curso: { tipo: "fk", etiqueta: "Colegio", requerido: true }
    }
  },
  estados_usuario: {
    tabla: "estados_usuario",
    pk: "id_estado_usuario",
    singular: "estado de usuario",
    referencia: true,
    duplicado: "Ya existe un estado con esa descripción",
    campos: {
      descripcion_estado: { tipo: "texto", etiqueta: "Descripción", max: 30, requerido: true }
    }
  },
  estados_colegio: {
    tabla: "estados_colegio",
    pk: "id_estado_colegio",
    singular: "estado de colegio",
    referencia: true,
    duplicado: "Ya existe un estado con esa descripción",
    campos: {
      descripcion_estado: { tipo: "texto", etiqueta: "Descripción", max: 30, requerido: true }
    }
  },
  estados_ventas: {
    tabla: "estados_ventas",
    pk: "id_estado_venta",
    singular: "estado de venta",
    referencia: true,
    publico: true,
    duplicado: "Ya existe un estado con esa descripción",
    campos: {
      descripcion_estado: { tipo: "texto", etiqueta: "Descripción", max: 30, requerido: true }
    }
  },
  servicios_adicionales: {
    tabla: "servicios_adicionales",
    pk: "id_servicio",
    singular: "servicio adicional",
    duplicado: "Ya existe un servicio adicional con ese nombre",
    campos: {
      nombre_servicio: { tipo: "texto", etiqueta: "Nombre del servicio", max: 80, requerido: true }
    }
  },
  codigos_descuento: {
    tabla: "codigos_descuento",
    pk: "id_codigo",
    singular: "código de descuento",
    duplicado: "Ya existe un código con ese nombre",
    campos: {
      codigo: {
        tipo: "texto", etiqueta: "Código", max: 30, minLargo: 3, requerido: true, mayusculas: true,
        patron: /^[A-Z0-9_-]+$/, mensajePatron: "El código solo admite letras, números, guion y guion bajo"
      },
      // Fracción: 0.10 = 10 %. Como máximo 1 (100 %).
      porcentaje_descuento: {
        tipo: "decimal", etiqueta: "Porcentaje de descuento", min: 0.0001, max: 1, decimales: 4, requerido: true,
        mensajeMin: "El porcentaje debe ser mayor que 0",
        mensajeMax: "El porcentaje no puede superar 1 (0.10 equivale a 10 %)"
      },
      estado_codigo: { tipo: "enum", etiqueta: "Estado", valores: ["activo", "inactivo"], porDefecto: "activo" }
    }
  },
  metodos_pagos: {
    tabla: "metodos_pagos",
    pk: "id_metodo_pago",
    singular: "método de pago",
    referencia: true,
    publico: true,
    duplicado: "Ya existe un método de pago con ese nombre",
    campos: {
      nombre_metodo: { tipo: "texto", etiqueta: "Nombre del método", max: 60, requerido: true }
    }
  }
};

// destinos, colegios y curso también los necesita el sitio público (registro, catálogo)
CATALOGOS.destinos.publico = true;
CATALOGOS.colegios.publico = true;
CATALOGOS.curso.publico = true;

function existeCatalogo(seccion) {
  return Object.hasOwn(CATALOGOS, seccion);
}

module.exports = { CATALOGOS, existeCatalogo };
