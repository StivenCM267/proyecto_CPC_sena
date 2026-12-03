// "Cerebro" de reglas de Leo: cada intención dice CUÁNDO aplica (detecta) y QUÉ responde (responder).
// Se prueban en orden y gana la primera que aplique. Los precios y cupos salen siempre de MySQL,
// nunca de memoria ni de la IA.
const { IVA, MIN_CANTIDAD, MAX_CANTIDAD } = require("../config/negocio");
const { calcularCotizacion } = require("../cotizaciones/cotizaciones.service");
const { pesos, tiene } = require("./leo.texto");
const K = require("./leo.conocimiento");

const { ACCION } = K;
const un = (texto) => texto.trim();

// ---------- Ayudas ----------
function describirPlan(p) {
  const partes = [`${p.nombre_item}${p.nombre_destino ? ` (${p.nombre_destino})` : ""}`];
  const detalle = [
    p.duracion_dias_plan ? `${p.duracion_dias_plan} días` : null,
    p.medio_transporte_plan,
    p.alimentacion_plan
  ].filter(Boolean);
  if (detalle.length) partes.push(detalle.join(" · "));
  partes.push(`${pesos(p.precio_base_item)} ${K.UNIDAD[p.unidad_venta_item] || ""}`.trim());
  partes.push(p.cupos_plan > 0 ? `Cupos disponibles: ${p.cupos_plan}` : "Sin cupos por ahora");
  return partes.join("\n");
}

const botonesPlanes = (planes) => [...planes.slice(0, 2).map((p) => ACCION.plan(p.id_item)), ACCION.catalogo].slice(0, 3);

// ---------- Intenciones ----------
const INTENCIONES = [
  {
    nombre: "saludo",
    detecta: ({ texto }) => texto.split(" ").length <= 4 && tiene(texto, "hola", "buenas", "buenos", "buen dia", "hey", "saludos", "holi"),
    responder: () => ({
      respuesta: un(`¡Hola! 👋 Soy Leo, el asistente de CPC Turismo.
Te cuento de destinos, planes y precios, cotizo tu viaje y te explico cómo reservar y pagar. ¿Qué quieres saber?`),
      acciones: [ACCION.catalogo, ACCION.armar],
      animo: "saludando"
    })
  },
  {
    nombre: "prom11",
    detecta: ({ texto }) => tiene(texto, "prom\\b", "prom ", "grado", "padrino", "colegio", "curso", "estudiante", "bachiller"),
    responder: () => ({
      respuesta: un(`Para Prom 11 y viajes de grado tenemos el Plan Padrino: incluye financiación en cuotas, coordinador exclusivo, seguro viajero, transporte y alojamiento en hoteles seleccionados.
Las condiciones para tu colegio las coordina la agencia: escríbenos por WhatsApp o desde Contacto.
Si eres estudiante, crea tu cuenta eligiendo tu colegio y curso para ver "Mi viaje".`),
      acciones: [ACCION.whatsapp, ACCION.contacto, ACCION.login],
      animo: "senalando"
    })
  },
  {
    nombre: "armar-plan",
    detecta: ({ texto }) => tiene(texto, "armar", "a medida", "personaliz", "mi propio plan", "arma tu plan"),
    responder: () => ({
      respuesta: "Puedes armar tu viaje a tu medida: eliges destino, hotel, actividades y transporte, y el sistema calcula el total con IVA. 🧩",
      acciones: [ACCION.armar],
      animo: "senalando"
    })
  },
  {
    // "cotízame Cartagena para 3 personas" o, tras hablar de un plan, solo "3 personas"
    nombre: "cotizar",
    detecta: ({ texto, personas, planes }) =>
      tiene(texto, "cotiz") || (personas !== null && (planes.mencionados.length > 0 || planes.contexto)),
    responder: async ({ planes, personas }) => {
      const candidatos = planes.mencionados.length ? planes.mencionados : planes.contexto ? [planes.contexto] : [];
      if (candidatos.length !== 1) {
        const lista = (candidatos.length ? candidatos : planes.todos).map((p) => `• ${p.nombre_item}`).join("\n");
        return {
          respuesta: `¿De cuál plan quieres la cotización?\n${lista}`,
          acciones: [ACCION.catalogo],
          animo: "pensando"
        };
      }
      const plan = candidatos[0];
      if (personas === null) {
        return {
          respuesta: `Con gusto cotizo "${plan.nombre_item}". ¿Para cuántas personas? (escribe solo el número)`,
          acciones: [ACCION.plan(plan.id_item)],
          animo: "pensando"
        };
      }
      if (personas < MIN_CANTIDAD || personas > MAX_CANTIDAD) {
        return { respuesta: `La cantidad debe estar entre ${MIN_CANTIDAD} y ${MAX_CANTIDAD} personas.`, acciones: [], animo: "pensando" };
      }
      try {
        const c = await calcularCotizacion({ items: [{ id: plan.id_item, quantity: personas }] });
        const lineas = [
          `Cotización de "${plan.nombre_item}" para ${personas} ${personas === 1 ? "persona" : "personas"}:`,
          `Subtotal: ${pesos(c.subtotal)}`,
          c.discount ? `Descuento: -${pesos(c.discount)}` : null,
          `IVA (${Math.round(IVA * 100)} %): ${pesos(c.tax)}`,
          `Total: ${pesos(c.total)}`,
          "Es informativa: los cupos se descuentan solo cuando reservas."
        ].filter(Boolean);
        return { respuesta: lineas.join("\n"), acciones: [ACCION.plan(plan.id_item), ACCION.login], animo: "celebrando" };
      } catch (error) {
        if (error.status === 409 || error.status === 400) return { respuesta: error.message, acciones: [ACCION.plan(plan.id_item)], animo: "pensando" };
        throw error;
      }
    }
  },
  {
    nombre: "cupos",
    detecta: ({ texto }) => tiene(texto, "cupo", "disponib", "quedan", "hay espacio", "agotad"),
    responder: ({ planes }) => {
      const lista = planes.mencionados.length ? planes.mencionados : planes.todos;
      return {
        respuesta: lista.map((p) => `• ${p.nombre_item}: ${p.cupos_plan > 0 ? `${p.cupos_plan} cupos` : "sin cupos"}`).join("\n"),
        acciones: botonesPlanes(lista),
        animo: "senalando"
      };
    }
  },
  {
    nombre: "cancelar",
    detecta: ({ texto }) => tiene(texto, "cancel", "devol", "reembols", "anular"),
    responder: () => ({
      respuesta: un(`Puedes cancelar tu reserva desde "Mi cuenta" mientras no tenga abonos; al cancelar, los cupos vuelven al plan.
Si ya hiciste abonos no se cancela desde el sistema: cualquier devolución se resuelve directamente con la agencia.`),
      acciones: [ACCION.miCuenta, ACCION.whatsapp],
      animo: "pensando"
    })
  },
  {
    nombre: "reservar",
    detecta: ({ texto }) => tiene(texto, "reserv", "comprar", "apartar", "inscrib"),
    responder: ({ planes }) => ({
      respuesta: un(`Para reservar:
1. Inicia sesión o crea tu cuenta.
2. Elige el plan y la fecha de viaje (debe ser posterior a hoy).
3. Escoge el método de pago y confirma.
La reserva queda Pendiente y tu cupo se separa de inmediato.`),
      acciones: [...(planes.mencionados.length === 1 ? [ACCION.plan(planes.mencionados[0].id_item)] : [ACCION.catalogo]), ACCION.login],
      animo: "senalando"
    })
  },
  {
    // Menciona un plan o destino concreto: se muestra el detalle real
    nombre: "plan-concreto",
    detecta: ({ planes, destinoSinPlan }) => planes.mencionados.length > 0 || Boolean(destinoSinPlan),
    responder: ({ planes, destinoSinPlan }) => {
      if (!planes.mencionados.length) {
        return {
          respuesta: `${destinoSinPlan.nombre_destino} es uno de nuestros destinos, pero todavía no tiene un plan publicado. Puedes armar uno a tu medida o escribirle a la agencia.`,
          acciones: [ACCION.armar, ACCION.whatsapp],
          animo: "pensando"
        };
      }
      const lista = planes.mencionados.slice(0, 3);
      const extra = planes.mencionados.length > 3 ? `\n…y ${planes.mencionados.length - 3} más en el catálogo.` : "";
      return {
        respuesta: `${lista.map(describirPlan).join("\n\n")}${extra}\n\nEl IVA (${Math.round(IVA * 100)} %) se suma al cotizar. Si quieres, dime "para 3 personas" y te cotizo.`,
        acciones: botonesPlanes(lista),
        animo: "senalando"
      };
    }
  },
  {
    nombre: "pagos",
    detecta: ({ texto }) => tiene(texto, "abono", "cuota", "financ", "metodo", "pse", "nequi", "tarjeta", "pagar", "pago", "pagos", "saldo"),
    responder: () => ({
      respuesta: un(`Tu reserva pasa por estos estados: Pendiente (sin abonos), Parcial (hay abonos, pero no cubren el total) y Pagada (los abonos suman el total).
Los abonos los registra la agencia y nunca pueden superar el total. Elegir "abono del 30 %" al reservar es solo una intención: no cobra nada.
Para coordinar tu pago escríbenos y te ayudamos.`),
      acciones: [ACCION.whatsapp, ACCION.miCuenta],
      animo: "senalando"
    })
  },
  {
    nombre: "descuento",
    detecta: ({ texto }) => tiene(texto, "codigo", "descuento", "cupon", "promocion", "oferta"),
    responder: () => ({
      respuesta: "Al cotizar puedes aplicar un código de descuento (uno por cotización). Los códigos no se publican: la agencia los entrega en sus campañas. Si tienes uno, escríbelo en el cotizador.",
      acciones: [ACCION.catalogo, ACCION.contacto],
      animo: "senalando"
    })
  },
  {
    nombre: "iva",
    detecta: ({ texto }) => tiene(texto, "iva", "impuesto"),
    responder: () => ({
      respuesta: `Los precios del catálogo no incluyen IVA: al cotizar se suma el ${Math.round(IVA * 100)} %, calculado sobre el subtotal menos el descuento. Todo está en pesos colombianos (COP).`,
      acciones: [],
      animo: "senalando"
    })
  },
  {
    nombre: "cuenta",
    detecta: ({ texto }) => tiene(texto, "registr", "crear cuenta", "mi cuenta", "contrasena", "clave", "olvide", "iniciar sesion", "login", "ingresar"),
    responder: ({ texto }) =>
      tiene(texto, "olvide", "recuper", "restablec", "contrasena", "clave")
        ? { respuesta: "Si olvidaste tu contraseña, puedes restablecerla con tu correo desde la pantalla de recuperación.", acciones: [ACCION.recuperar, ACCION.login], animo: "senalando" }
        : { respuesta: "Puedes crear tu cuenta desde la pantalla de inicio de sesión. Si eliges tu colegio y curso, quedas como estudiante y verás \"Mi viaje\".", acciones: [ACCION.login], animo: "senalando" }
  },
  {
    nombre: "contacto",
    detecta: ({ texto }) => tiene(texto, "contact", "whatsapp", "telefono", "llamar", "asesor", "humano", "persona real", "horario", "correo de"),
    responder: () => ({
      respuesta: `Atendemos ${K.HORARIO}. Puedes escribirnos por WhatsApp, desde la sección Contacto o llamar al ${K.TELEFONO}.`,
      acciones: [ACCION.whatsapp, ACCION.contacto],
      animo: "senalando"
    })
  },
  {
    nombre: "destinos",
    detecta: ({ texto }) => tiene(texto, "destino", "lugares", "donde viajar", "a donde", "conocer", "ciudades"),
    responder: ({ destinos, planes }) => {
      const conPlan = new Set(planes.todos.map((p) => p.nombre_destino));
      const lista = destinos.map((d) => `• ${d.nombre_destino}${conPlan.has(d.nombre_destino) ? "" : " (próximamente)"}`).join("\n");
      return {
        respuesta: `Estos son nuestros destinos:\n${lista}\n\nPregúntame por cualquiera y te cuento los planes y precios.`,
        acciones: [ACCION.catalogo],
        animo: "senalando"
      };
    }
  },
  {
    nombre: "precios",
    detecta: ({ texto }) => tiene(texto, "precio", "cuesta", "cuanto", "valor", "tarifa", "costo", "plan", "paquete", "barato"),
    responder: ({ planes }) => ({
      respuesta: `Nuestros planes (precio por persona, sin IVA):\n${planes.todos
        .map((p) => `• ${p.nombre_item}: ${pesos(p.precio_base_item)}`)
        .join("\n")}\n\nDime cuál te interesa y te doy el detalle o la cotización.`,
      acciones: [ACCION.catalogo, ACCION.armar],
      animo: "senalando"
    })
  },
  {
    nombre: "gracias",
    detecta: ({ texto }) => tiene(texto, "gracias", "genial", "perfecto", "listo", "vale\\b"),
    responder: () => ({ respuesta: "¡Con gusto! 🦁 Si necesitas algo más, aquí estaré.", acciones: [], animo: "celebrando" })
  },
  {
    nombre: "despedida",
    detecta: ({ texto }) => tiene(texto, "chao", "adios", "hasta luego", "nos vemos", "bye"),
    responder: () => ({ respuesta: "¡Hasta pronto! Que tengas un excelente viaje. ✈️", acciones: [], animo: "despedida" })
  }
];

module.exports = { INTENCIONES };
