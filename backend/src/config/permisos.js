// Matriz de permisos por rol. Es la ÚNICA fuente de verdad: el backend la usa
// para autorizar y el frontend la recibe al iniciar sesión para mostrar u ocultar opciones.
//
// Los nombres de sección son los mismos del panel de administración.
// Acciones: ver, crear, editar. "eliminar" no se concede a ningún rol: lo que
// tiene historial se anula o se inactiva con un estado.
const VER = ["ver"];
const GESTIONAR = ["ver", "crear", "editar"];
const CONSULTAR_Y_AJUSTAR = ["ver", "editar"]; // ventas: ajustar y cancelar (no se crean a mano)
const CONSULTAR_Y_REGISTRAR = ["ver", "crear"]; // abonos: registrar (no se editan ni se borran)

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
    // Ventas: se consultan; se ajustan y cancelan (editar) y se les registran abonos (crear).
    // Las cotizaciones, detalles, reservas y boletas las genera el sistema: solo se consultan.
    cotizaciones: VER,
    detalles_ventas: VER,
    ventas: CONSULTAR_Y_AJUSTAR,
    reservas: VER,
    abonos: CONSULTAR_Y_REGISTRAR,
    boletas: VER,
    roles: GESTIONAR,
    estados_usuario: GESTIONAR,
    estados_colegio: GESTIONAR,
    estados_ventas: GESTIONAR,
    metodos_pagos: GESTIONAR,
    codigos_descuento: GESTIONAR,
    mensajes_contacto: VER,
    suscriptores_newsletter: VER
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
    cotizaciones: VER,
    detalles_ventas: VER,
    ventas: CONSULTAR_Y_AJUSTAR,
    reservas: VER,
    abonos: CONSULTAR_Y_REGISTRAR,
    boletas: VER,
    codigos_descuento: VER, // consulta los códigos para atender al cliente
    mensajes_contacto: VER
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
