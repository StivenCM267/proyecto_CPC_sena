const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const SwaggerParser = require("@apidevtools/swagger-parser");
const { iniciar, CUENTAS } = require("./helpers");
const { construirOpenApi } = require("../src/docs/openapi");

// Las pruebas nunca deben llamar a una IA real
delete process.env.LEO_IA_URL;
delete process.env.LEO_IA_KEY;
delete process.env.LEO_IA_MODEL;

let api;
test.before(async () => { api = await iniciar(); });
test.after(async () => { await api.cerrar(); });

const spec = construirOpenApi({ produccion: false });
const METODOS = ["get", "post", "put", "patch", "delete"];
const operaciones = () => Object.entries(spec.paths).flatMap(([ruta, ops]) => METODOS.filter((m) => ops[m]).map((m) => ({ ruta, metodo: m, op: ops[m] })));

// ---- Rutas reales del backend, leídas del código (app.js + cada archivo *.routes.js) ----
function rutasDelCodigo() {
  const src = path.join(__dirname, "..", "src");
  const app = fs.readFileSync(path.join(src, "app.js"), "utf8");
  const archivoDe = Object.fromEntries([...app.matchAll(/const (\w+) = require\("(\.\/[^"]+\.routes)"\)/g)].map((m) => [m[1], m[2]]));
  const rutas = new Set();
  const agregar = (metodo, prefijo, ruta) => {
    let completa = (prefijo + (ruta === "/" ? "" : ruta)).replace(/^\/api/, "") || "/";
    completa = completa.replace(/:(\w+)/g, "{$1}");
    rutas.add(`${metodo.toUpperCase()} ${completa}`);
  };
  for (const [, prefijo, variable] of app.matchAll(/app\.use\("([^"]+)", (\w+)\)/g)) {
    const archivo = archivoDe[variable];
    if (!archivo) continue;
    const codigo = fs.readFileSync(path.join(src, archivo + ".js"), "utf8");
    for (const [, metodo, ruta] of codigo.matchAll(/router\.(get|post|put|patch|delete)\("([^"]*)"/g)) agregar(metodo, prefijo, ruta);
  }
  for (const [, metodo, ruta] of app.matchAll(/app\.(get|post|put|patch|delete)\("(\/api[^"]*)"/g)) agregar(metodo, "", ruta);
  return rutas;
}

test("la especificación es un OpenAPI 3.0 válido", async () => {
  const validada = await SwaggerParser.validate(structuredClone(spec));
  assert.match(validada.openapi, /^3\.0\./);
  assert.ok(validada.info.title && validada.info.version);
});

test("TODAS las rutas del backend están documentadas (y no hay rutas documentadas que no existan)", () => {
  const enCodigo = rutasDelCodigo();
  const enSpec = new Set(operaciones().map(({ ruta, metodo }) => `${metodo.toUpperCase()} ${ruta}`));
  assert.ok(enCodigo.size >= 30, `se esperaban ≥30 rutas en el código y hay ${enCodigo.size}`);
  const sinDocumentar = [...enCodigo].filter((r) => !enSpec.has(r));
  const sobrantes = [...enSpec].filter((r) => !enCodigo.has(r));
  assert.deepEqual(sinDocumentar, [], "Rutas del código SIN documentar en OpenAPI: " + sinDocumentar.join(", "));
  assert.deepEqual(sobrantes, [], "Rutas documentadas que NO existen en el código: " + sobrantes.join(", "));
});

test("cada operación tiene resumen, etiqueta, operationId único y respuestas", () => {
  const ids = new Set();
  for (const { ruta, metodo, op } of operaciones()) {
    const nombre = `${metodo.toUpperCase()} ${ruta}`;
    assert.ok(op.summary, `${nombre}: falta summary`);
    assert.ok(op.tags?.length, `${nombre}: falta tag`);
    assert.ok(op.responses && Object.keys(op.responses).length, `${nombre}: faltan respuestas`);
    assert.ok(op.operationId && !ids.has(op.operationId), `${nombre}: operationId faltante o repetido`);
    ids.add(op.operationId);
  }
});

test("las rutas protegidas declaran JWT y documentan 401; las del panel también 403", () => {
  for (const { ruta, metodo, op } of operaciones()) {
    const nombre = `${metodo.toUpperCase()} ${ruta}`;
    const protegida = (op.security || []).some((s) => "bearerAuth" in s);
    if (ruta.startsWith("/admin/")) {
      assert.ok(protegida, `${nombre}: el panel debe exigir bearerAuth`);
      assert.ok(op.responses[401] && op.responses[403], `${nombre}: debe documentar 401 y 403`);
    } else if (protegida) {
      assert.ok(op.responses[401], `${nombre}: debe documentar 401`);
    }
  }
  for (const publica of ["/auth/login", "/auth/registro", "/auth/olvide-password", "/auth/restablecer-password", "/cotizaciones/calcular", "/catalogo/publico", "/contacto", "/newsletter", "/leo"]) {
    const op = Object.values(spec.paths[publica])[0];
    assert.deepEqual(op.security, [], `${publica} es pública: no debe pedir token`);
  }
});

test("los cuerpos de las peticiones salen de los esquemas Zod reales (no se escriben a mano)", () => {
  const login = spec.components.schemas.Login;
  assert.deepEqual(login.required.sort(), ["correo", "password"]);
  const registro = spec.components.schemas.Registro;
  assert.deepEqual(registro.properties.tipoDocumento.enum, ["CC", "TI", "CE", "PA", "RC"]);
  assert.equal(registro.properties.password.minLength, 8);
  // el cliente NO puede mandar precios ni totales ni rol
  for (const nombre of ["CalcularCotizacion", "Reservar", "Registro"]) {
    const props = Object.keys(spec.components.schemas[nombre].properties);
    for (const prohibido of ["price", "total", "precio", "rol"]) assert.ok(!props.includes(prohibido), `${nombre} no debe aceptar «${prohibido}»`);
  }
  assert.ok(spec.components.schemas.Catalogo_destinos.properties.nombre_destino, "los catálogos salen de catalogos.config.js");
  assert.ok(spec.components.schemas.ServicioCrear_PLAN.properties.ext_cupos_plan, "los servicios salen de servicios.config.js");
});

test("los ejemplos de la documentación funcionan contra la API real", async () => {
  const ejemplo = (ruta, metodo) => spec.paths[ruta][metodo].requestBody.content["application/json"].example;

  const login = await api.http("POST", "/auth/login", null, { ...ejemplo("/auth/login", "post"), correo: CUENTAS.cliente });
  assert.equal(login.http, 200);
  for (const clave of Object.keys(spec.components.schemas.RespuestaSesion.properties)) assert.ok(clave in login, `la respuesta de login debe traer «${clave}»`);
  for (const clave of Object.keys(spec.components.schemas.Usuario.properties)) assert.ok(clave in login.usuario, `usuario debe traer «${clave}»`);

  const calculo = await api.http("POST", "/cotizaciones/calcular", null, ejemplo("/cotizaciones/calcular", "post"));
  assert.equal(calculo.http, 200);
  assert.equal(calculo.total, 1039500, "el ejemplo de la documentación (2 × $550.000 con PROM11) debe dar $1.039.500");
  for (const clave of Object.keys(spec.components.schemas.CalculoCotizacion.properties)) assert.ok(clave in calculo, `el cálculo debe traer «${clave}»`);

  const leo = await api.http("POST", "/leo", null, ejemplo("/leo", "post"));
  assert.equal(leo.http, 200);
  for (const clave of spec.components.schemas.RespuestaLeo.required) assert.ok(clave in leo, `la respuesta de Leo debe traer «${clave}»`);
  assert.ok(spec.components.schemas.RespuestaLeo.properties.animo.enum.includes(leo.animo), `el ánimo «${leo.animo}» debe estar documentado`);

  const reserva = await api.http("POST", "/ventas", login.token, ejemplo("/ventas", "post"));
  assert.equal(reserva.http, 201);
  for (const clave of Object.keys(spec.components.schemas.VentaReservada.properties)) assert.ok(clave in reserva, `la reserva debe traer «${clave}»`);
});

test("GET /api/openapi.json y /api/docs se publican fuera de producción", async () => {
  const json = await fetch(api.base + "/openapi.json");
  assert.equal(json.status, 200);
  assert.match((await json.json()).openapi, /^3\.0\./);

  const docs = await fetch(api.base + "/docs/");
  assert.equal(docs.status, 200);
  assert.match(await docs.text(), /swagger-ui/i);
  const csp = docs.headers.get("content-security-policy");
  assert.ok(csp && !csp.includes("upgrade-insecure-requests"), "la CSP de la documentación no debe forzar HTTPS (rompe la página en HTTP)");
  assert.equal((await fetch(api.base + "/docs/swagger-ui-bundle.js")).status, 200);
});

test("en producción la documentación NO se publica (salvo DOCS_ENABLED=true)", () => {
  const { habilitada } = require("../src/docs/swagger");
  const antes = { NODE_ENV: process.env.NODE_ENV, DOCS: process.env.DOCS_ENABLED };
  try {
    process.env.NODE_ENV = "production"; delete process.env.DOCS_ENABLED;
    assert.equal(habilitada(), false);
    process.env.DOCS_ENABLED = "true";
    assert.equal(habilitada(), true);
    process.env.NODE_ENV = "development"; delete process.env.DOCS_ENABLED;
    assert.equal(habilitada(), true);
  } finally {
    process.env.NODE_ENV = antes.NODE_ENV;
    if (antes.DOCS === undefined) delete process.env.DOCS_ENABLED; else process.env.DOCS_ENABLED = antes.DOCS;
  }
});

test("en producción la descripción no incluye las cuentas de prueba", () => {
  assert.ok(!construirOpenApi({ produccion: true }).info.description.includes("Cpc2026*Demo"));
  assert.ok(construirOpenApi({ produccion: false }).info.description.includes("Cpc2026*Demo"));
});

test("docs/openapi.json (el archivo exportado) está al día con el código", () => {
  const archivo = path.join(__dirname, "..", "..", "docs", "openapi.json");
  assert.ok(fs.existsSync(archivo), "falta docs/openapi.json: ejecuta «npm run openapi»");
  assert.deepEqual(JSON.parse(fs.readFileSync(archivo, "utf8")), JSON.parse(JSON.stringify(spec)), "docs/openapi.json está desactualizado: ejecuta «npm run openapi»");
});
