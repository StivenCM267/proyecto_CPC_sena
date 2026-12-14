// Textos legales del sitio. Es el ÚNICO lugar donde se editan: la página completa, la ventana del
// registro y el pie de página leen de aquí.
//
// ANTES DE PUBLICAR: completa los datos de la empresa (nit, direccion, rnt) y haz revisar los textos
// por un abogado. Lo que está vacío no se muestra. Lo redactado sobre reservas, abonos y cancelaciones
// sigue las reglas del sistema (docs/REGLAS_DE_NEGOCIO.md); si cambian las políticas reales de la
// agencia (por ejemplo, devoluciones), cámbialas también aquí.

export const EMPRESA = {
  marca: "CPC Turismo",
  razonSocial: "Caminantes por Colombia",
  nit: "", // Ej: "900.123.456-7"
  direccion: "", // Ej: "Calle 00 # 00-00, Bogotá, Colombia"
  rnt: "", // Registro Nacional de Turismo, Ej: "12345"
  correo: "caminates.col@gmail.com",
  telefono: "+57 322 2323442",
};

export const ACTUALIZADO = "13 de diciembre de 2026";

// Líneas de identificación del responsable (solo las que tienen dato)
export function datosEmpresa() {
  const e = EMPRESA;
  return [
    `${e.razonSocial} (${e.marca})`,
    e.nit && `NIT: ${e.nit}`,
    e.rnt && `Registro Nacional de Turismo (RNT): ${e.rnt}`,
    e.direccion && `Domicilio: ${e.direccion}`,
    `Correo: ${e.correo}`,
    `Teléfono / WhatsApp: ${e.telefono}`,
  ].filter(Boolean);
}

// Cada sección: { id, titulo, bloques }. Un bloque es un párrafo (texto),
// una lista ({ lista: [...] }) o los datos de la empresa ({ empresa: true }).
const TERMINOS = {
  clave: "terminos",
  titulo: "Términos y condiciones",
  resumen:
    "Reglas para usar el sitio, cotizar, reservar y pagar viajes con " + EMPRESA.marca + ".",
  secciones: [
    {
      id: "aceptacion",
      titulo: "1. Aceptación de los términos",
      bloques: [
        "Estos términos regulan el uso del sitio web y de los servicios de " +
          EMPRESA.razonSocial +
          " (en adelante, “la Agencia”). Al crear una cuenta, iniciar sesión, cotizar o reservar, declaras que los leíste y que los aceptas. Si no estás de acuerdo, no uses el sitio.",
        { empresa: true },
      ],
    },
    {
      id: "cuenta",
      titulo: "2. Tu cuenta",
      bloques: [
        "Para guardar cotizaciones, reservar y ver tu historial necesitas una cuenta. Cotizar no requiere cuenta.",
        {
          lista: [
            "Debes dar información verdadera y actualizada. El correo y el documento de identidad no pueden estar asociados a más de una cuenta.",
            "Quien se registra desde el sitio queda como cliente; si elige colegio y curso, queda como estudiante. Las cuentas de administrador y empleado solo las crea la Agencia.",
            "Eres responsable de tu contraseña y de lo que se haga con tu cuenta. Si sospechas un uso no autorizado, cámbiala y avísanos.",
            "La sesión dura 2 horas y se cierra por inactividad. Tras varios intentos fallidos de ingreso desde la misma conexión, el acceso se bloquea temporalmente (15 minutos).",
            "Podemos suspender o inactivar cuentas con datos falsos, uso fraudulento o que incumplan estos términos.",
          ],
        },
      ],
    },
    {
      id: "menores",
      titulo: "3. Menores de edad y viajes de grado",
      bloques: [
        "Muchos de nuestros planes son viajes de grado en los que participan estudiantes que pueden ser menores de 18 años. En esos casos:",
        {
          lista: [
            "La inscripción, el pago y la autorización de viaje deben ser realizados o autorizados por el padre, la madre o el representante legal.",
            "Quien registra a un menor declara que tiene la facultad legal de hacerlo y que cumplirá los requisitos de documentación y autorización de viaje de menores que exija la ley o el transportador.",
            "Si te registras como estudiante, el colegio y el curso que elijas se asocian a tus reservas.",
          ],
        },
      ],
    },
    {
      id: "catalogo",
      titulo: "4. Catálogo, cotizaciones y precios",
      bloques: [
        {
          lista: [
            "Los planes y servicios (planes, hoteles, actividades, transportes y extras) son los publicados en el catálogo. Un servicio inactivo no se puede cotizar ni reservar.",
            "Todos los precios están en pesos colombianos (COP). El total de una cotización se calcula así: subtotal, menos el descuento del código (si aplica), más el IVA vigente (hoy 5 %). El sitio muestra el valor calculado por nuestro sistema.",
            "Una cotización es informativa: no reserva cupos ni garantiza disponibilidad. Los cupos se descuentan solo al reservar.",
            "Al guardar una cotización o al reservar, el precio queda congelado: si el catálogo cambia después, lo ya cotizado o reservado no cambia.",
            "Solo se puede usar un código de descuento por cotización y los descuentos no se acumulan. Los códigos pueden inactivarse en cualquier momento.",
            "Procuramos que la información (fotos, descripciones, itinerarios) sea exacta, pero puede contener errores involuntarios. Lo que vale es lo indicado en tu cotización o reserva.",
          ],
        },
      ],
    },
    {
      id: "reservas",
      titulo: "5. Reservas",
      bloques: [
        {
          lista: [
            "Para reservar debes iniciar sesión y elegir una fecha de viaje posterior a hoy.",
            "Al reservar se crea tu venta en estado Pendiente y se descuentan los cupos de los planes elegidos. Si no hay cupos suficientes, la reserva no se realiza.",
            "La preferencia de pago que indiques (pagar después, abono del 30 % o pago total) es solo una intención: no genera ningún cobro ni cambia el estado de tu reserva.",
            "El personal de la Agencia puede ajustar una reserva (agregar o quitar servicios, cambiar cantidades) y el sistema recalcula el total y los cupos. Una reserva cancelada no se puede reactivar o modificar: si lo necesitas, se crea una nueva.",
          ],
        },
      ],
    },
    {
      id: "pagos",
      titulo: "6. Pagos y abonos",
      bloques: [
        {
          lista: [
            "Los abonos los registra el personal de la Agencia cuando recibe tu pago. Cada abono queda con su fecha y no se edita ni se borra, para conservar el historial del dinero.",
            "La suma de los abonos nunca puede superar el total de la reserva.",
            "El estado de tu reserva se actualiza solo: Pendiente (sin abonos), Parcial (abonos menores al total) y Pagado (abonos iguales al total). Cancelado es un estado final.",
            "Los métodos de pago disponibles son los que aparecen al reservar y pueden cambiar con el tiempo.",
          ],
        },
      ],
    },
    {
      id: "cancelaciones",
      titulo: "7. Cancelaciones y devoluciones",
      bloques: [
        {
          lista: [
            "Puedes cancelar tu reserva desde Mi cuenta mientras no tenga abonos registrados. Al cancelar, la reserva pasa a Cancelado, las reservas de cada servicio se cancelan y los cupos vuelven a estar disponibles. Es definitivo.",
            "Si tu reserva ya tiene abonos, no se cancela desde el sitio: comunícate con la Agencia por los canales de contacto. Cualquier devolución se gestiona directamente con la Agencia, según las condiciones del plan contratado y las políticas de los proveedores (hoteles, transportadores, operadores), y puede incluir retenciones por costos ya incurridos.",
            "También puedes cancelar un viaje comunicándote con nosotros; la cancelación queda registrada cuando la Agencia la confirma.",
          ],
        },
      ],
    },
    {
      id: "cambios-agencia",
      titulo: "8. Cambios y situaciones fuera de nuestro control",
      bloques: [
        "Los viajes dependen de terceros y de condiciones externas (clima, orden público, cierres de vías o atractivos, decisiones de autoridades, fallas de transporte). Si alguna de ellas nos obliga a cambiar fechas, rutas, hoteles o actividades, te lo informaremos lo antes posible y buscaremos contigo una alternativa equivalente. Lo anterior se entiende sin perjuicio de los derechos que la ley reconoce a los consumidores.",
      ],
    },
    {
      id: "boletas",
      titulo: "9. Boletas",
      bloques: [
        "Si registras el código de una boleta en tu cuenta, esta queda pendiente de verificación por la Agencia. Cada código es único y no puede registrarse dos veces.",
      ],
    },
    {
      id: "uso",
      titulo: "10. Uso adecuado del sitio",
      bloques: [
        "Te comprometes a usar el sitio de forma lícita. Está prohibido suplantar a otras personas, intentar acceder a cuentas o datos ajenos, vulnerar la seguridad, automatizar el envío de formularios (spam) o usar el sitio para fines distintos a los de una agencia de viajes.",
      ],
    },
    {
      id: "leo",
      titulo: "11. Asistente virtual Leo",
      bloques: [
        "Leo es un asistente virtual que orienta sobre planes, precios y procesos. Sus respuestas son informativas y pueden contener errores; no constituyen una oferta ni modifican estos términos. Para decisiones de compra, confía en la cotización o reserva generada por el sistema o en lo que te confirme el personal de la Agencia. No escribas contraseñas ni datos bancarios en el chat.",
      ],
    },
    {
      id: "responsabilidad",
      titulo: "12. Responsabilidad",
      bloques: [
        "La Agencia organiza y comercializa los planes; algunos servicios (alojamiento, transporte, actividades) son prestados por proveedores aliados que responden por su propia prestación. La Agencia responde conforme a la ley colombiana y no responde por hechos de fuerza mayor o caso fortuito, por información falsa o incompleta entregada por el usuario, ni por el incumplimiento de requisitos de viaje que corresponden al viajero (documentos, autorizaciones, estado de salud).",
      ],
    },
    {
      id: "propiedad",
      titulo: "13. Propiedad intelectual",
      bloques: [
        "El nombre, el logo, las imágenes, los textos y el diseño del sitio pertenecen a la Agencia o a sus licenciantes. No puedes copiarlos ni usarlos con fines comerciales sin autorización escrita.",
      ],
    },
    {
      id: "datos",
      titulo: "14. Tus datos personales",
      bloques: [
        "Tratamos tus datos conforme a nuestra Política de privacidad y tratamiento de datos personales, que forma parte de estos términos.",
      ],
    },
    {
      id: "cambios",
      titulo: "15. Cambios en estos términos",
      bloques: [
        "Podemos actualizar estos términos. La versión vigente es la publicada en el sitio, con su fecha de actualización. Las reservas ya realizadas se rigen por los términos vigentes al momento de reservar.",
      ],
    },
    {
      id: "ley",
      titulo: "16. Ley aplicable y contacto",
      bloques: [
        "Estos términos se rigen por las leyes de la República de Colombia. Para peticiones, quejas, reclamos o sugerencias, escríbenos o llámanos:",
        { empresa: true },
        "Si no estás conforme con nuestra respuesta, puedes acudir a la Superintendencia de Industria y Comercio (SIC), autoridad de protección al consumidor.",
      ],
    },
  ],
};

const PRIVACIDAD = {
  clave: "privacidad",
  titulo: "Política de privacidad",
  resumen:
    "Qué datos tuyos recogemos, para qué los usamos, con quién los compartimos y cómo ejercer tus derechos.",
  secciones: [
    {
      id: "responsable",
      titulo: "1. Responsable del tratamiento",
      bloques: [
        "El responsable del tratamiento de tus datos personales es:",
        { empresa: true },
        "Esta política se redacta conforme al artículo 15 de la Constitución, la Ley 1581 de 2012 (protección de datos personales) y sus decretos reglamentarios.",
      ],
    },
    {
      id: "datos",
      titulo: "2. Datos que recogemos",
      bloques: [
        {
          lista: [
            "Registro: nombre completo, correo electrónico, tipo y número de documento, teléfono (opcional) y contraseña (se guarda cifrada, nunca en texto). Si eres estudiante o representas a un colegio: colegio y curso.",
            "Cotizaciones y reservas: servicios elegidos, destino, fechas de viaje, método de pago, abonos registrados y boletas.",
            "Contacto y boletín: nombre, correo, asunto y mensaje que nos escribes; correo de quien se suscribe al boletín.",
            "Asistente Leo: los mensajes que escribes en el chat.",
            "Datos técnicos: dirección IP de la conexión (para limitar intentos de ingreso y envíos de formularios) y datos de tu sesión.",
          ],
        },
        "No pedimos datos de tarjetas bancarias en el sitio. No recogemos datos sensibles; si en algún momento necesitáramos alguno (por ejemplo, una condición de salud para un plan), te lo pediremos de forma expresa y será opcional.",
      ],
    },
    {
      id: "menores",
      titulo: "3. Datos de niños, niñas y adolescentes",
      bloques: [
        "Como organizamos viajes de grado, podemos tratar datos de menores de edad. Lo hacemos solo para gestionar su inscripción y viaje, respetando su interés superior y con la autorización de su padre, madre o representante legal, a quien le corresponde otorgarla. Ni a los menores ni a sus representantes se les obliga a responder preguntas sobre datos sensibles.",
      ],
    },
    {
      id: "finalidades",
      titulo: "4. Para qué usamos tus datos",
      bloques: [
        {
          lista: [
            "Crear y administrar tu cuenta y autenticarte.",
            "Cotizar, reservar, registrar abonos y gestionar cancelaciones y boletas.",
            "Coordinar tu viaje con hoteles, transportadores y operadores.",
            "Enviarte mensajes sobre tu cuenta y tus reservas (por ejemplo, recuperación de contraseña).",
            "Responder tus mensajes de contacto, peticiones, quejas y reclamos.",
            "Enviarte el boletín con novedades y ofertas, solo si te suscribes; puedes darte de baja cuando quieras.",
            "Cumplir obligaciones legales, contables y de seguridad, y prevenir fraudes y abusos.",
            "Mejorar el sitio y el asistente Leo.",
          ],
        },
      ],
    },
    {
      id: "autorizacion",
      titulo: "5. Autorización",
      bloques: [
        "Al marcar la casilla de aceptación al crear tu cuenta nos das tu autorización previa, expresa e informada para tratar tus datos conforme a esta política. Puedes revocarla o solicitar la supresión de tus datos cuando no exista un deber legal o contractual de conservarlos.",
      ],
    },
    {
      id: "terceros",
      titulo: "6. Con quién compartimos tus datos",
      bloques: [
        "No vendemos tus datos. Solo los compartimos cuando es necesario para prestarte el servicio:",
        {
          lista: [
            "Proveedores del viaje: hoteles, transportadores, guías y operadores, con los datos necesarios para tu reserva.",
            "Servicios tecnológicos: envío de correo electrónico (por ejemplo, Gmail/Google) y, si está activado, un proveedor externo de inteligencia artificial que procesa los últimos mensajes del chat con Leo para generar la respuesta.",
            "Entidades de pago y autoridades, cuando la ley lo exija o para procesar un pago.",
          ],
        },
        "Algunos de estos proveedores pueden tener servidores fuera de Colombia, lo que implica una transferencia o transmisión internacional de datos. Solo los usamos con proveedores que ofrezcan niveles adecuados de protección.",
      ],
    },
    {
      id: "seguridad",
      titulo: "7. Seguridad",
      bloques: [
        "Aplicamos medidas técnicas y administrativas razonables: contraseñas cifradas, sesiones que vencen, límite de intentos de ingreso y permisos por rol (cada cliente ve solo sus datos y el personal solo accede a lo que su rol permite). Ningún sistema es 100 % infalible; si detectamos un incidente que afecte tus datos, actuaremos conforme a la ley.",
      ],
    },
    {
      id: "conservacion",
      titulo: "8. Cuánto tiempo conservamos tus datos",
      bloques: [
        "Conservamos tus datos mientras tengas una cuenta o una relación con nosotros y durante el tiempo que exijan las obligaciones legales, contables y de atención de reclamos. Por esa razón, el historial de reservas y abonos no se elimina. Después los suprimimos o anonimizamos.",
      ],
    },
    {
      id: "derechos",
      titulo: "9. Tus derechos",
      bloques: [
        "Como titular de los datos puedes:",
        {
          lista: [
            "Conocer, actualizar y rectificar tus datos.",
            "Solicitar prueba de la autorización que nos diste.",
            "Ser informado del uso que hemos dado a tus datos.",
            "Presentar quejas ante la Superintendencia de Industria y Comercio (SIC).",
            "Revocar la autorización y/o solicitar la supresión de tus datos, cuando proceda.",
            "Acceder gratuitamente a tus datos personales.",
          ],
        },
        "Desde Mi cuenta puedes actualizar tu teléfono, correo y contraseña. Para cualquier otra consulta o reclamo escríbenos al correo indicado arriba, con tu nombre y documento. Responderemos las consultas en máximo 10 días hábiles y los reclamos en máximo 15 días hábiles, prorrogables conforme a la ley.",
      ],
    },
    {
      id: "cookies",
      titulo: "10. Cookies y almacenamiento del navegador",
      bloques: [
        "El sitio no usa cookies publicitarias ni de seguimiento de terceros. Sí guarda información en tu navegador para funcionar:",
        {
          lista: [
            "Sesión (sessionStorage): tu token de sesión; se borra al cerrar la pestaña o la sesión.",
            "Preferencias (localStorage): tu correo si marcas “Recordarme”, el aviso de tutorial ya visto y marcas de tiempo para cerrar la sesión por inactividad.",
          ],
        },
        "Puedes borrar estos datos desde la configuración de tu navegador; algunas funciones, como mantener la sesión iniciada, dejarán de funcionar.",
      ],
    },
    {
      id: "cambios",
      titulo: "11. Cambios en esta política",
      bloques: [
        "Podemos actualizar esta política; la versión vigente es la publicada en el sitio, con su fecha de actualización. Si el cambio es sustancial, te lo comunicaremos por los medios disponibles.",
      ],
    },
  ],
};

export const LEGAL = { terminos: TERMINOS, privacidad: PRIVACIDAD };
export const RUTAS_LEGALES = {
  terminos: "/terminos-y-condiciones",
  privacidad: "/politica-de-privacidad",
};
