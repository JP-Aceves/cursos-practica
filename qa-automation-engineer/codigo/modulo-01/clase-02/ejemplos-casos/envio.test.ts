import { test } from "node:test";
import assert from "node:assert/strict";
import { envioCentimos } from "./envio.ts";

const reglas: Array<[nombre: string, socio: boolean, subtotal: number, esperado: number]> = [
  ["R1: socio con pedido pequeño", true, 2000, 0],
  ["R2: no socio, justo en el límite", false, 5000, 0],
  ["R3: no socio, un céntimo por debajo", false, 4999, 499],
];

for (const [nombre, socio, subtotal, esperado] of reglas) {
  test(nombre, () => {
    assert.equal(envioCentimos(socio, subtotal), esperado);
  });
}
