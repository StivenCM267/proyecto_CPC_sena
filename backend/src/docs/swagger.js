const express = require("express");
const helmet = require("helmet");
const swaggerUi = require("swagger-ui-express");
const { construirOpenApi } = require("./openapi");

// La documentación interactiva se publica en:
//   GET /api/docs          → Swagger UI (probar la API desde el navegador)
//   GET /api/openapi.json  → la especificación OpenAPI 3.0 (para Postman, Insomnia, generadores de clientes...)
//
// Por seguridad NO se publica en producción, salvo que se active con DOCS_ENABLED=true.
// Mostrar todos los endpoints a cualquiera le ahorra trabajo a quien quiera atacar el sistema.
const habilitada = () => process.env.NODE_ENV !== "production" || process.env.DOCS_ENABLED === "true";

const estilos = `
  .swagger-ui .topbar { display: none; }
  .swagger-ui .info .title { color: #12223b; }
  .swagger-ui .opblock-tag { border-bottom-color: #f5b83d; }
`;

function documentacion() {
  const router = express.Router();
  if (!habilitada()) return router; // sin rutas: las peticiones caen al 404 normal

  const especificacion = construirOpenApi();
  router.get("/openapi.json", (req, res) => res.json(especificacion));
  router.use(
    "/docs",
    // Mismas cabeceras de Helmet que el resto de la API, salvo "upgrade-insecure-requests": en HTTP (local o una red
    // interna) obliga al navegador a pedir los scripts por HTTPS y la página queda en blanco.
    helmet.contentSecurityPolicy({ directives: { "upgrade-insecure-requests": null } }),
    swaggerUi.serve,
    swaggerUi.setup(especificacion, {
      customSiteTitle: "API CPC · Documentación",
      customCss: estilos,
      swaggerOptions: {
        persistAuthorization: true, // no pierde el token al recargar la página
        displayRequestDuration: true,
        docExpansion: "list",
        filter: true
      }
    })
  );
  return router;
}

module.exports = { documentacion, habilitada };
