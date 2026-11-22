// Catálogos del panel (destinos, colegios, cursos, estados, métodos de pago) en el backend real.
import { API, peticion } from "./authService.js";

const ADMIN = `${API}/admin/catalogos`;

// Secciones del panel que ya se guardan en MySQL
export const SECCIONES_BD = [
  "codigos_descuento",
  "catalogo_items",
  "servicios_adicionales",
  "destinos",
  "colegios",
  "curso",
  "estados_usuario",
  "estados_colegio",
  "estados_ventas",
  "metodos_pagos",
];

// Todas las tablas que el rol puede ver, con los mismos nombres de columna del panel
export const listarCatalogosAPI = (token) => peticion(ADMIN, { token });
export const crearRegistroAPI = (token, seccion, datos) =>
  peticion(`${ADMIN}/${seccion}`, { metodo: "POST", datos, token });
export const editarRegistroAPI = (token, seccion, id, datos) =>
  peticion(`${ADMIN}/${seccion}/${id}`, { metodo: "PATCH", datos, token });

// Lo que necesita el sitio público (registro, catálogo): no requiere sesión
export const catalogoPublicoAPI = () => peticion(`${API}/catalogo/publico`);
