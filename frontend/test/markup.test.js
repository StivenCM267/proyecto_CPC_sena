import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { build } from "esbuild";
process.env.TZ = "America/Bogota"; // las fechas se formatean con la zona horaria
const SNAPSHOT = new URL("./markup.snapshot.json", import.meta.url);
test("El marcado de portal, administración y planes no cambia (los estilos dependen de él)", async () => {
  const result = await build({
    entryPoints: [fileURLToPath(new URL("./markup.entry.jsx", import.meta.url))],
    bundle: true,
    write: false,
    format: "cjs",
    platform: "node",
    jsx: "automatic",
    external: ["jsdom"],
    loader: { ".css": "empty" },
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const module = { exports: {} };
  new Function("module", "exports", "require", result.outputFiles[0].text)(module, module.exports, createRequire(import.meta.url));
  const current = Object.fromEntries(
    Object.entries(await module.exports.snapshot()).map(([name, markup]) => [name, createHash("sha256").update(markup).digest("hex").slice(0, 16)]),
  );
  if (process.env.UPDATE_SNAPSHOT || !existsSync(SNAPSHOT)) return writeFileSync(SNAPSHOT, JSON.stringify(current, null, 1) + "\n");
  const expected = JSON.parse(readFileSync(SNAPSHOT, "utf8"));
  const changed = Object.keys({ ...expected, ...current }).filter((name) => expected[name] !== current[name]);
  assert.deepEqual(changed, [], "Cambió el marcado de: " + changed.join(", ") + ". Si fue intencional: UPDATE_SNAPSHOT=1 npm test");
});
