import { test } from "node:test";
import assert from "node:assert/strict";
import { siguiente, type Estado, type Evento } from "./pedido.ts";

const validas: Array<[Estado, Evento, Estado]> = [
  ["creado", "pagar", "pagado"],
  ["creado", "cancelar", "cancelado"],
  ["pagado", "enviar", "enviado"],
  ["pagado", "cancelar", "cancelado"],
  ["enviado", "entregar", "entregado"],
];

for (const [estado, evento, esperado] of validas) {
  test(`válida: ${estado} + ${evento} -> ${esperado}`, () => {
    assert.equal(siguiente(estado, evento), esperado);
  });
}

const estados: Estado[] = ["creado", "pagado", "enviado", "entregado", "cancelado"];
const eventos: Evento[] = ["pagar", "enviar", "entregar", "cancelar"];

for (const estado of estados) {
  for (const evento of eventos) {
    const esValida = validas.some(([e, v]) => e === estado && v === evento);
    if (esValida) continue;
    test(`inválida: ${estado} + ${evento} se rechaza`, () => {
      assert.equal(siguiente(estado, evento), null);
    });
  }
}
