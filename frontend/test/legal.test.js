// Etiqueta de las reservas en el historial y textos legales (términos y política de privacidad).
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { mkdtempSync, rmSync } from "node:fs";
import { build } from "esbuild";

// Los módulos del frontend importan sin extensión (lo resuelve Vite): se empaquetan con esbuild
async function cargar(ruta) {
  const salida = await build({
    entryPoints: [fileURLToPath(new URL(ruta, import.meta.url))],
    bundle: true, write: false, format: "esm", platform: "node", jsx: "automatic",
    external: ["react", "react-dom", "react-router-dom"],
  });
  return import("data:text/javascript;base64," + Buffer.from(salida.outputFiles[0].text).toString("base64"));
}

test("historial: la etiqueta sigue el estado de la venta, no el de la cotización", async () => {
  const { estadoReserva } = await cargar("../src/utils/portalModel.js");
  const estados = [
    { id_estado_venta: 1, descripcion_estado: "Pendiente" },
    { id_estado_venta: 2, descripcion_estado: "Parcial" },
    { id_estado_venta: 3, descripcion_estado: "Pagado" },
    { id_estado_venta: 4, descripcion_estado: "Cancelado" },
  ];
  const cot = { id_cotizacion: 7, estado_cotizacion: "confirmado" }; // sigue "confirmado" aunque se cancele
  const db = (idEstado) => ({ estados_ventas: estados, ventas: idEstado ? [{ id_cotizacion_venta: 7, id_estado_venta: idEstado }] : [] });

  assert.deepEqual(estadoReserva(db(4), cot), { texto: "Cancelado", clase: "cancelado" });
  assert.deepEqual(estadoReserva(db(1), cot), { texto: "Pendiente", clase: "pendiente" });
  assert.deepEqual(estadoReserva(db(2), cot), { texto: "Parcial", clase: "parcial" });
  assert.deepEqual(estadoReserva(db(3), cot), { texto: "Pagado", clase: "pagado" });
  // sin venta: se ve el estado de la cotización
  assert.deepEqual(estadoReserva(db(0), { id_cotizacion: 8, estado_cotizacion: "abierto" }), { texto: "abierto", clase: "abierto" });
});

test("legal: términos y privacidad tienen secciones con id único, título y contenido", async () => {
  const { LEGAL, RUTAS_LEGALES } = await cargar("../src/data/legal.js");
  assert.deepEqual(Object.keys(LEGAL).sort(), ["privacidad", "terminos"]);
  for (const [clave, doc] of Object.entries(LEGAL)) {
    assert.equal(doc.clave, clave);
    assert.ok(RUTAS_LEGALES[clave].startsWith("/"));
    const ids = doc.secciones.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length, `ids repetidos en ${clave}`);
    for (const s of doc.secciones) {
      assert.ok(s.titulo && s.bloques.length, `sección vacía: ${s.id}`);
    }
  }
  // el pie de página enlaza a #cookies
  assert.ok(LEGAL.privacidad.secciones.some((s) => s.id === "cookies"));
});

test("legal: los datos de la empresa que están vacíos no se muestran", async () => {
  const { datosEmpresa, EMPRESA } = await cargar("../src/data/legal.js");
  const lineas = datosEmpresa();
  assert.ok(lineas.some((l) => l.includes(EMPRESA.correo)));
  assert.ok(lineas.every((l) => !/undefined|NIT: $|Domicilio: $/.test(l)));
  assert.equal(lineas.some((l) => l.startsWith("NIT")), Boolean(EMPRESA.nit));
});

test("legal: el documento se dibuja completo, con fecha y datos de contacto", async () => {
  // Este módulo usa JSX y react: se empaqueta dentro de la carpeta de pruebas para que Node encuentre node_modules
  const carpeta = mkdtempSync(fileURLToPath(new URL("./.tmp-", import.meta.url)));
  try {
    const salida = carpeta + "/legal.mjs";
    await build({
      stdin: {
        contents: 'export { default as LegalDocument } from "../src/components/legal/LegalDocument.jsx"; export * from "../src/data/legal.js";',
        resolveDir: fileURLToPath(new URL("./", import.meta.url)),
      },
      bundle: true, format: "esm", platform: "node", jsx: "automatic", outfile: salida,
      external: ["react", "react-dom", "react/jsx-runtime"], logLevel: "error",
    });
    const { renderToStaticMarkup } = await import("react-dom/server");
    const React = await import("react");
    const { LegalDocument, LEGAL, EMPRESA } = await import(salida);
    for (const doc of Object.keys(LEGAL)) {
      const html = renderToStaticMarkup(React.createElement(LegalDocument, { doc }));
      assert.match(html, /Última actualización/);
      assert.ok(html.includes(EMPRESA.correo));
      for (const s of LEGAL[doc].secciones) assert.ok(html.includes(`id="${s.id}"`), s.id);
    }
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
});
