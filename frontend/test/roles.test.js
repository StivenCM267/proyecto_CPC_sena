import test from "node:test";
import assert from "node:assert/strict";
import { homeFor, destinationFor } from "../src/utils/roles.js";
test("Redirección del login por rol, retorno a reserva y next seguro", () => {
  for (const [role, path] of [
    ["admin", "/admin"],
    ["estudiante", "/mi-viaje"],
    ["cliente", "/mi-cuenta"],
  ]) {
    const user = { role };
    assert.equal(homeFor(user), path);
    for (const next of [
      null,
      "/login",
      "/admin.html",
      "/mi-cuenta",
      "/mi-viaje",
      "//otro.example",
      "/\\otro.example",
    ])
      assert.equal(destinationFor(user, next), path);
    assert.equal(destinationFor(user, "/reservar"), "/reservar");
  }
});
