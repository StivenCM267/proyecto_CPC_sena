// Convierte los esquemas REALES del backend (Zod y la configuración de catálogos) a JSON Schema
// de OpenAPI 3.0. Así la documentación no se escribe a mano: si cambia una validación, cambia la doc.
const { z } = require("zod");

const MAX_SEGURO = Number.MAX_SAFE_INTEGER;

// Quita el "ruido" que genera Zod: el regex enorme de los correos, el tope de 9007199254740991
// y el "mayor que 0" expresado como exclusiveMinimum (se deja como minimum: 1 en los enteros).
function limpiar(nodo) {
  if (Array.isArray(nodo)) return nodo.map(limpiar);
  if (!nodo || typeof nodo !== "object") return nodo;
  const salida = {};
  for (const [clave, valor] of Object.entries(nodo)) {
    if (clave === "$schema") continue;
    if (clave === "pattern" && nodo.format === "email") continue;
    if (clave === "maximum" && valor === MAX_SEGURO) continue;
    salida[clave] = limpiar(valor);
  }
  if (salida.type === "integer" && salida.exclusiveMinimum === true && salida.minimum === 0) {
    salida.minimum = 1;
    delete salida.exclusiveMinimum;
  }
  return salida;
}

function desdeZod(esquema) {
  return limpiar(
    z.toJSONSchema(esquema, { target: "openapi-3.0", io: "input", unrepresentable: "any", reused: "inline" })
  );
}

// ---- Campos de la configuración de catálogos (catalogos.config.js / servicios.config.js) ----
// tipos: texto | email | entero | decimal | fk | enum
function desdeCampo(campo) {
  const base = { description: campo.etiqueta };
  switch (campo.tipo) {
    case "texto":
      return { ...base, type: "string", maxLength: campo.max, ...(campo.minLargo ? { minLength: campo.minLargo } : campo.requerido ? { minLength: 1 } : {}) };
    case "email":
      return { ...base, type: "string", format: "email", maxLength: campo.max };
    case "entero":
      return { ...base, type: "integer", minimum: campo.min ?? 0, maximum: campo.max };
    case "decimal":
      return { ...base, type: "number", minimum: campo.min ?? 0, maximum: campo.max };
    case "fk":
      return { ...base, type: "integer", minimum: 1, ...(campo.nullable ? { nullable: true } : {}) };
    case "enum":
      return { ...base, type: "string", enum: campo.valores };
    default:
      return base;
  }
}

// Esquema de objeto a partir de un conjunto de campos. `crear`: los obligatorios (sin valor por defecto) van en `required`.
function esquemaDeCampos(campos, { crear = true, prefijo = "" } = {}) {
  const propiedades = {};
  const requeridos = [];
  for (const [nombre, campo] of Object.entries(campos)) {
    const esquema = desdeCampo(campo);
    if (campo.porDefecto !== undefined) esquema.default = campo.porDefecto;
    propiedades[prefijo + nombre] = esquema;
    if (crear && campo.requerido && campo.porDefecto === undefined) requeridos.push(prefijo + nombre);
  }
  return { type: "object", properties: propiedades, ...(requeridos.length ? { required: requeridos } : {}) };
}

module.exports = { desdeZod, desdeCampo, esquemaDeCampos };
