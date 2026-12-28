import { test, before } from "node:test";
import assert from "node:assert/strict";

const API = "http://localhost:47100/api/v1";

async function pedir(ruta: string, opciones: RequestInit = {}) {
  return fetch(`${API}${ruta}`, {
    ...opciones,
    headers: { "content-type": "application/json", ...opciones.headers },
  });
}

async function tokenDe(correo: string, contrasena: string): Promise<string> {
  const respuesta = await pedir("/sesiones", {
    method: "POST",
    body: JSON.stringify({ correo, contrasena }),
  });
  const cuerpo = (await respuesta.json()) as { token: string };
  return cuerpo.token;
}

before(async () => {
  await pedir("/pruebas/reiniciar", { method: "POST" });
});

test("el nombre de 2 caracteres se rechaza", async () => {
  const respuesta = await pedir("/cuentas", {
    method: "POST",
    body: JSON.stringify({
      nombre_usuario: "ab",
      correo: "dos@colmado.test",
      contrasena: "una-clave-larga-12",
    }),
  });
  assert.equal(respuesta.status, 400);
});

test("un no socio con 5.000 céntimos no paga envío", async () => {
  const token = await tokenDe("beto@colmado.test", "Beto-prueba-2026");
  const autorizacion = { authorization: `Bearer ${token}` };
  await pedir("/carrito/lineas", {
    method: "POST",
    headers: autorizacion,
    body: JSON.stringify({ producto_id: 10, cantidad: 1 }),
  });
  const respuesta = await pedir("/pedidos", { method: "POST", headers: autorizacion });
  const pedido = (await respuesta.json()) as { subtotal_centimos: number; envio_centimos: number };
  assert.equal(pedido.subtotal_centimos, 5000);
  assert.equal(pedido.envio_centimos, 0);
});
