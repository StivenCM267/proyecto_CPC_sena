// Matriz de permisos por rol. Es la ÚNICA fuente de verdad: el backend la usa
// para autorizar y el frontend la recibe al iniciar sesión para mostrar u ocultar opciones.
//
// Los nombres de sección son los mismos del panel de administración.
// Acciones: ver, crear, editar. "eliminar" no se concede a ningún rol: lo que
// tiene historial se anula o se inactiva con un estado.
const VER = ["ver"];
const GESTIONAR = ["ver", "crear", "editar"];

const PERMISOS = {
  admin: {
    directorio: VER, // nombres de usuarios para mostrar compradores en ventas
    referencias: VER, // leer estados y métodos de pago (etiquetas del panel)
    usuarios: GESTIONAR,
    destinos: GESTIONAR,
    colegios: GESTIONAR,
    curso: GESTIONAR,
    catalogo_items: GESTIONAR,
    servicios_adicionales: GESTIONAR,
    cotizaciones: GESTIONAR,
    detalles_ventas: GESTIONAR,
    ventas: GESTIONAR,
    reservas: GESTIONAR,
    abonos: GESTIONAR,
    boletas: GESTIONAR,
    roles: GESTIONAR,
    estados_usuario: GESTIONAR,
    estados_colegio: GESTIONAR,
    estados_ventas: GESTIONAR,
    metodos_pagos: GESTIONAR
  },
  empleado: {
    directorio: VER,
    referencias: VER, // ve las etiquetas de estados y métodos de pago sin administrarlos
    // Consulta el catálogo pero no lo modifica
    destinos: VER,
    colegios: VER,
    curso: VER,
    catalogo_items: VER,
    servicios_adicionales: VER,
    // Atiende el proceso de venta
    cotizaciones: GESTIONAR,
    detalles_ventas: GESTIONAR,
    ventas: GESTIONAR,
    reservas: GESTIONAR,
    abonos: GESTIONAR,
    boletas: GESTIONAR
  }
  // cliente y estudiante no tienen acceso al panel
};

function permisosDe(rol) {
  return PERMISOS[rol] || {};
}

function puede(rol, seccion, accion) {
  return Boolean(PERMISOS[rol]?.[seccion]?.includes(accion));
}

module.exports = { permisosDe, puede };
