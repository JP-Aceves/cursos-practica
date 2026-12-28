import { test, before } from "node:test";
import assert from "node:assert/strict";
import { pedir, tokenDe, como } from "./colmado.ts";

let ana = "";
let admin = "";

before(async () => {
  await pedir("/pruebas/reiniciar", { method: "POST" });
  ana = await tokenDe("ana@colmado.test", "Ana-prueba-2026");
  admin = await tokenDe("admin@colmado.test", "Admin-prueba-2026");
});

async function pedidoNuevo(): Promise<string> {
  await pedir("/carrito/lineas", {
    method: "POST",
    headers: como(ana),
    body: JSON.stringify({ producto_id: 2, cantidad: 1 }),
  });
  const respuesta = await pedir("/pedidos", { method: "POST", headers: como(ana) });
  const pedido = (await respuesta.json()) as { id: string };
  return pedido.id;
}

async function mover(id: string, accion: string, token: string): Promise<number> {
  const respuesta = await pedir(`/pedidos/${id}/${accion}`, { method: "POST", headers: como(token) });
  return respuesta.status;
}

test("un pedido enviado no se puede cancelar", async () => {
  const id = await pedidoNuevo();
  await mover(id, "pagar", ana);
  await mover(id, "enviar", admin);
  assert.equal(await mover(id, "cancelar", ana), 409);
});

test("un pedido cancelado no se puede pagar", async () => {
  const id = await pedidoNuevo();
  await mover(id, "cancelar", ana);
  assert.equal(await mover(id, "pagar", ana), 409);
});
