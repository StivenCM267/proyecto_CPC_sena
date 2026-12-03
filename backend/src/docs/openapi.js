// Especificación OpenAPI 3.0 de la API de CPC. Se arma en el momento a partir del código real:
//  - cuerpos de las peticiones → esquemas Zod del backend
//  - secciones y campos de catálogos → catalogos.config.js / servicios.config.js
//  - quién puede hacer qué → matriz de permisos (config/permisos.js)
const { securitySchemes, responses, schemas } = require("./componentes");
const rutasAuth = require("./rutas/auth");
const rutasTienda = require("./rutas/tienda");
const rutasPanel = require("./rutas/panel");
const rutasLeo = require("./rutas/leo");
const paquete = require("../../package.json");

const tags = [
  { name: "Salud", description: "Comprobar que el servidor y la base de datos responden." },
  { name: "Autenticación", description: "Registro, login (JWT) y datos de la sesión." },
  { name: "Recuperar contraseña", description: "Enlace de un solo uso por correo (Gmail / SMTP)." },
  { name: "Catálogo público", description: "Lo que muestra el sitio sin necesidad de cuenta." },
  { name: "Cotizaciones", description: "El servidor calcula todo el dinero." },
  { name: "Ventas y reservas", description: "Reservar con cupos, portal del cliente, cancelaciones y boletas." },
  { name: "Asistente Leo", description: "Chat con Leo, la mascota virtual: precios y cotizaciones desde la base de datos." },
  { name: "Contacto y boletín", description: "Formularios públicos con límite de envíos." },
  { name: "Usuarios (panel)", description: "Gestión de usuarios y roles (solo administrador)." },
  { name: "Catálogos (panel)", description: "CRUD genérico sobre una lista blanca de secciones." },
  { name: "Servicios (panel)", description: "Catálogo de servicios con detalle por tipo (hotel, plan, actividad, extra, transporte)." },
  { name: "Abonos y ajustes (panel)", description: "Abonos y ajustes de una venta por el personal." }
];

function descripcion(produccion) {
  return `
API del proyecto **Caminantes por Colombia (CPC)**: plataforma de turismo con sitio público, cuenta de cliente y panel de administración.

## Cómo probarla desde esta página
1. Abre **Autenticación → POST /auth/login**, pulsa *Try it out* y *Execute*.
2. Copia el valor de \`token\` de la respuesta.
3. Pulsa **Authorize** (candado, arriba a la derecha), pega el token y confirma.
4. Ya puedes probar los endpoints con candado 🔒. El token dura **2 horas**.
${produccion ? "" : `
**Cuentas de prueba** (contraseña \`Cpc2026*Demo\`): administrador \`diego.pena@example.com\` · empleado \`valentina.rios@example.com\` · cliente \`mariana.cardenas@example.com\` · estudiante \`camila.restrepo@example.com\`.
`}
## Reglas que conviene conocer
- **Autenticación** = quién eres (JWT). **Autorización** = qué puedes hacer (rol + matriz de permisos). Sin token o con token inválido → \`401\`; con sesión pero sin permiso → \`403\`.
- **El servidor calcula el dinero**: nunca confía en precios ni totales que envíe el cliente.
- **Nada se elimina**: lo que tiene historial se inactiva o se cancela (el único \`DELETE\` es quitar una línea de una venta).
- Los errores siempre traen \`mensaje\`; los de validación (\`400\`) traen además \`errores\` por campo.
- Las rutas sensibles (login, registro, recuperar contraseña, formularios) tienen **límite de intentos** y responden \`429\`.
- Moneda: pesos colombianos (COP). Las fechas de viaje son solo fecha (\`AAAA-MM-DD\`).

## Roles
\`admin\` (administrador) · \`empleado\` · \`cliente\` · \`estudiante\`. Cliente y estudiante no tienen acceso a las rutas \`/admin/...\`.
`.trim();
}

function construirOpenApi({ produccion = process.env.NODE_ENV === "production" } = {}) {
  return {
    openapi: "3.0.3",
    info: {
      title: "API Caminantes por Colombia (CPC)",
      version: paquete.version,
      description: descripcion(produccion),
      contact: { name: "Equipo CPC" }
    },
    // URL relativa: "Try it out" funciona en cualquier host donde se publique la API
    servers: [{ url: "/api", description: "Servidor actual" }],
    tags,
    paths: { ...rutasAuth(), ...rutasTienda(), ...rutasLeo(), ...rutasPanel() },
    components: { securitySchemes, responses, schemas }
  };
}

module.exports = { construirOpenApi };
