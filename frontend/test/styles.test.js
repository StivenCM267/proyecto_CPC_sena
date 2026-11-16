import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
test("Las diez hojas de estilo originales se conservan sin cambios", () => {
  const manifest = JSON.parse(
    readFileSync(
      new URL("./original-css.sha256.json", import.meta.url),
      "utf8",
    ),
  );
  for (const [file, expected] of Object.entries(manifest)) {
    const bytes = readFileSync(
      new URL("../public/css/" + file, import.meta.url),
    );
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"),
      expected,
      file,
    );
  }
});
