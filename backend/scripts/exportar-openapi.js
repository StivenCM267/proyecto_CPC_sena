// Genera docs/openapi.json (en la raíz del proyecto) a partir del código.
// Uso:  npm run openapi   (desde backend/)
// El archivo sirve para importar la API en Postman o Insomnia, o para entregarlo como documentación.
const fs = require("node:fs");
const path = require("node:path");
process.env.NODE_ENV = process.env.NODE_ENV || "development"; // incluye las cuentas de prueba en la descripción
const { construirOpenApi } = require("../src/docs/openapi");

const destino = path.join(__dirname, "..", "..", "docs", "openapi.json");
fs.mkdirSync(path.dirname(destino), { recursive: true });
fs.writeFileSync(destino, JSON.stringify(construirOpenApi({ produccion: false }), null, 2) + "\n");
console.log("Especificación OpenAPI escrita en", path.relative(process.cwd(), destino));
