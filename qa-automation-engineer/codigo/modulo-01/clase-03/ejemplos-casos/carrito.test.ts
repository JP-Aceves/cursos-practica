import { test, before } from "node:test";
import assert from "node:assert/strict";
import { pedir, tokenDe, como } from "./colmado.ts";

let beto = "";

before(async () => {
  await pedir("/pruebas/reiniciar", { method: "POST" });
  beto = await tokenDe("beto@colmado.test", "Beto-prueba-2026");
});

test("el carrito rechaza una cantidad de 0", async () => {
  const respuesta = await pedir("/carrito/lineas", {
    method: "POST",
    headers: como(beto),
    body: JSON.stringify({ producto_id: 2, cantidad: 0 }),
  });
  assert.equal(respuesta.status, 400);
});
