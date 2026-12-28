import { test } from "node:test";
import assert from "node:assert/strict";
import { nombreValido } from "./usuario.ts";

const casos: Array<[longitud: number, esperado: boolean]> = [
  [0, false], [2, false], [3, true], [4, true], // el vacío y el borde inferior
  [19, true], [20, true], [21, false], // el borde superior
];

for (const [longitud, esperado] of casos) {
  test(`nombre de ${longitud} caracteres -> ${esperado}`, () => {
    const nombre = "x".repeat(longitud); // Given: la entrada
    const resultado = nombreValido(nombre); // When: se ejecuta
    assert.equal(resultado, esperado); // Then: se compara con la regla escrita
  });
}
