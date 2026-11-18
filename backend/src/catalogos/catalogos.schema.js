const { z } = require("zod");
const { CATALOGOS } = require("./catalogos.config");

// Los textos opcionales vacíos ("") se guardan como NULL
const vacioANulo = (esquema) => z.preprocess((v) => (v === "" ? null : v), esquema);

function validadorCampo(c) {
  const et = c.etiqueta;
  const obligatorio = `${et}: campo obligatorio`;

  switch (c.tipo) {
    case "texto": {
      let v = z.string(obligatorio).trim().max(c.max, `${et}: máximo ${c.max} caracteres`);
      if (c.requerido) return v.min(1, obligatorio);
      return vacioANulo(v.nullable());
    }
    case "email": {
      const v = z.email(`${et}: correo inválido`).trim().toLowerCase().max(c.max, `${et}: demasiado largo`);
      return vacioANulo(v.nullable());
    }
    case "entero": {
      const v = z.number(obligatorio).int(`${et} debe ser un número entero`)
        .min(c.min ?? 0, `${et} no puede ser menor que ${c.min ?? 0}`)
        .max(c.max, `${et} no puede ser mayor que ${c.max}`);
      return c.requerido ? v : vacioANulo(v.nullable());
    }
    case "decimal": {
      // Dinero: máximo 2 decimales (se redondea)
      const v = z.number(obligatorio)
        .min(c.min ?? 0, `${et} no puede ser menor que ${c.min ?? 0}`)
        .max(c.max, `${et} es demasiado grande`)
        .transform((n) => Math.round(n * 100) / 100);
      return c.requerido ? v : vacioANulo(v.nullable());
    }
    case "fk": {
      const v = z.number(`${et}: selecciona una opción`).int().positive(`${et}: selecciona una opción`);
      return c.nullable ? vacioANulo(v.nullable()) : v;
    }
    case "enum":
      return z.enum(c.valores, `${et} inválido`);
    default:
      throw new Error(`Tipo de campo desconocido: ${c.tipo}`);
  }
}

// Esquema para crear: obligatorios obligatorios, y los que tienen valor por defecto lo toman
function esquemaCrear(cfg) {
  const forma = {};
  for (const [nombre, c] of Object.entries(cfg.campos)) {
    let v = validadorCampo(c);
    if (c.porDefecto !== undefined) v = v.default(c.porDefecto);
    else if (!c.requerido) v = v.optional();
    forma[nombre] = v;
  }
  return z.object(forma);
}

// Esquema para editar: todos opcionales (solo se actualiza lo que llega), sin valores por defecto
function esquemaEditar(cfg) {
  const forma = {};
  for (const [nombre, c] of Object.entries(cfg.campos)) {
    forma[nombre] = validadorCampo(c).optional();
  }
  return z.object(forma).refine((d) => Object.values(d).some((x) => x !== undefined), {
    message: "No hay datos para actualizar"
  });
}

// Se arman una sola vez al iniciar. Zod descarta los campos que no están en la lista.
const ESQUEMAS = Object.fromEntries(
  Object.entries(CATALOGOS).map(([seccion, cfg]) => [
    seccion,
    { crear: esquemaCrear(cfg), editar: esquemaEditar(cfg) }
  ])
);

const idSchema = z.coerce.number().int().positive();

module.exports = { ESQUEMAS, idSchema, validadorCampo };
