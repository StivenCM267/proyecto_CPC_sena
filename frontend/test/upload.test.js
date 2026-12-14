// Subida de imágenes a Cloudinary y selección de servicios existentes en el panel
// (servidor falso: no necesita backend, base de datos ni internet).
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const memoria = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const base64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const token = `${base64({ alg: "HS256" })}.${base64({ sub: "4", exp: Math.floor(Date.now() / 1000) + 3600 })}.firma`;

const FIRMA = {
  cloudName: "demo", apiKey: "123", timestamp: 1700000000, folder: "cpc", allowedFormats: "jpg,jpeg,png,webp",
  maxMb: 5, signature: "abc123", uploadUrl: "https://api.cloudinary.com/v1_1/demo/image/upload"
};
let llamadas;
let respuestaCloudinary;
let subirImagen;

test.before(async () => {
  globalThis.sessionStorage = memoria();
  globalThis.window = { dispatchEvent: () => {} };
  globalThis.fetch = async (url, opciones = {}) => {
    llamadas.push({ url, metodo: opciones.method, cabeceras: opciones.headers || {}, cuerpo: opciones.body });
    if (String(url).endsWith("/api/admin/uploads/firma")) return { ok: true, status: 200, json: async () => FIRMA };
    return respuestaCloudinary;
  };
  ({ subirImagen } = await import("../src/services/uploadService.js"));
});
test.beforeEach(() => {
  llamadas = [];
  respuestaCloudinary = { ok: true, status: 200, json: async () => ({ secure_url: "https://res.cloudinary.com/demo/image/upload/v1/cpc/foto.jpg" }) };
  sessionStorage.setItem("sesionCPC", JSON.stringify({ rol: "admin", id: 4, token }));
});

const foto = (nombre = "foto.jpg", tipo = "image/jpeg", bytes = 10) => new File([new Uint8Array(bytes)], nombre, { type: tipo });

test("sube la imagen con la firma del servidor y devuelve la URL de Cloudinary", async () => {
  const url = await subirImagen(foto());
  assert.equal(url, "https://res.cloudinary.com/demo/image/upload/v1/cpc/foto.jpg");
  assert.equal(llamadas.length, 2);
  assert.equal(llamadas[0].cabeceras.Authorization, `Bearer ${token}`);
  assert.equal(llamadas[1].url, FIRMA.uploadUrl);
  const enviado = llamadas[1].cuerpo;
  assert.ok(enviado.get("file") instanceof File);
  for (const [campo, valor] of [["api_key", "123"], ["timestamp", "1700000000"], ["signature", "abc123"], ["folder", "cpc"], ["allowed_formats", "jpg,jpeg,png,webp"]]) {
    assert.equal(enviado.get(campo), valor, campo);
  }
  assert.equal(enviado.get("api_secret"), null, "el secret nunca viaja desde el navegador");
});

test("rechaza archivos que no son JPG/PNG/WEBP sin llamar a ningún servidor", async () => {
  await assert.rejects(() => subirImagen(foto("a.pdf", "application/pdf")), /JPG, PNG o WEBP/);
  assert.equal(llamadas.length, 0);
});

test("rechaza imágenes que superan el máximo", async () => {
  await assert.rejects(() => subirImagen(foto("grande.jpg", "image/jpeg", 6 * 1024 * 1024)), /máximo es 5 MB/);
  assert.equal(llamadas.length, 1, "solo se pidió la firma; no se subió nada");
});

test("muestra el mensaje de Cloudinary si rechaza la imagen", async () => {
  respuestaCloudinary = { ok: false, status: 400, json: async () => ({ error: { message: "Invalid Signature" } }) };
  await assert.rejects(() => subirImagen(foto()), /Invalid Signature/);
});

test("sin sesión no se puede subir", async () => {
  sessionStorage.removeItem("sesionCPC");
  await assert.rejects(() => subirImagen(foto()), /Inicia sesión/);
});

test("asset(): las imágenes de Cloudinary se piden optimizadas; las rutas locales no cambian", async () => {
  const { asset } = await import("../src/utils/format.js");
  assert.equal(
    asset("https://res.cloudinary.com/demo/image/upload/v17/cpc/a.jpg"),
    "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto/v17/cpc/a.jpg",
  );
  assert.equal(
    asset("https://res.cloudinary.com/demo/image/upload/w_300/v17/cpc/a.jpg"),
    "https://res.cloudinary.com/demo/image/upload/w_300/v17/cpc/a.jpg",
    "si ya trae transformaciones, no se toca",
  );
  assert.equal(asset("imagenes/cartagena.jfif"), "/imagenes/cartagena.jfif");
});

test("itemOptions: ofrece los servicios existentes del tipo pedido por su nombre", async () => {
  // adminModel importa sin extensión (lo resuelve Vite): se empaqueta con esbuild, igual que markup.test.js
  const salida = await build({ entryPoints: [fileURLToPath(new URL("../src/utils/adminModel.js", import.meta.url))], bundle: true, write: false, format: "esm", platform: "node" });
  const { adminModel } = await import("data:text/javascript;base64," + Buffer.from(salida.outputFiles[0].text).toString("base64"));
  const model = adminModel({
    destinos: [{ id_destino: 1, nombre_destino: "Cartagena" }],
    catalogo_items: [
      { id_item: 4, tipo_item: "ACTIVIDAD", nombre_item: "Tour ciudad amurallada", id_destino_item: 1, estado_item: "activo" },
      { id_item: 5, tipo_item: "ACTIVIDAD", nombre_item: "Snorkel", id_destino_item: null, estado_item: "activo" },
      { id_item: 6, tipo_item: "ACTIVIDAD", nombre_item: "Buceo", id_destino_item: null, estado_item: "inactivo" },
      { id_item: 9, tipo_item: "TRANSPORTE", nombre_item: "Bus", id_destino_item: null, estado_item: "activo" },
    ],
  });
  assert.deepEqual(model.itemOptions("ACTIVIDAD", "").map((o) => o.label), ["Tour ciudad amurallada · Cartagena", "Snorkel"]);
  assert.deepEqual(model.itemOptions("ACTIVIDAD", "6,5").map((o) => o.label), ["Tour ciudad amurallada · Cartagena", "Snorkel", "Buceo (inactivo)"], "el ya elegido se conserva aunque esté inactivo");
  assert.deepEqual(model.itemOptions("TRANSPORTE").map((o) => o.value), [9]);
});
