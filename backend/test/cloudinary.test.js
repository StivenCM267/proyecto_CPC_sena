// Pruebas de la firma de Cloudinary: no necesitan base de datos ni red.
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { firmarSubida, firmar } = require("../src/config/cloudinary");

const VARIABLES = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET", "CLOUDINARY_FOLDER"];
const guardadas = Object.fromEntries(VARIABLES.map((v) => [v, process.env[v]]));
test.afterEach(() => {
  for (const v of VARIABLES) guardadas[v] === undefined ? delete process.env[v] : (process.env[v] = guardadas[v]);
});

test("sin variables CLOUDINARY_* no se puede firmar (el controlador responde 503)", () => {
  for (const v of VARIABLES) delete process.env[v];
  assert.equal(firmarSubida(), null);
});

test("la firma sigue la regla de Cloudinary: parámetros ordenados + secret, en SHA-1", () => {
  process.env.CLOUDINARY_CLOUD_NAME = "demo";
  process.env.CLOUDINARY_API_KEY = "123456";
  process.env.CLOUDINARY_API_SECRET = "secreto";
  process.env.CLOUDINARY_FOLDER = "cpc";
  const datos = firmarSubida(1_700_000_000_000);
  const esperada = crypto
    .createHash("sha1")
    .update("allowed_formats=jpg,jpeg,png,webp&folder=cpc&timestamp=1700000000" + "secreto")
    .digest("hex");
  assert.equal(datos.signature, esperada);
  assert.equal(datos.timestamp, 1700000000);
  assert.equal(datos.uploadUrl, "https://api.cloudinary.com/v1_1/demo/image/upload");
  assert.equal(datos.apiKey, "123456");
});

test("la respuesta nunca incluye el API secret", () => {
  process.env.CLOUDINARY_CLOUD_NAME = "demo";
  process.env.CLOUDINARY_API_KEY = "123456";
  process.env.CLOUDINARY_API_SECRET = "secreto-super-privado";
  assert.ok(!JSON.stringify(firmarSubida()).includes("secreto-super-privado"));
});

test("firmar ordena los parámetros alfabéticamente sin importar cómo lleguen", () => {
  assert.equal(firmar({ b: 2, a: 1 }, "s"), firmar({ a: 1, b: 2 }, "s"));
});
