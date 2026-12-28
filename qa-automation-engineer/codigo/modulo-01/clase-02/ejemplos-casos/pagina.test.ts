import { test } from "node:test";
import assert from "node:assert/strict";
import { cabeEnPagina } from "./pagina.ts";

// Dos valores por límite: el borde y su vecino de fuera.
test("2 valores: 20 cabe", () => assert.equal(cabeEnPagina(20), true));
test("2 valores: 21 no cabe", () => assert.equal(cabeEnPagina(21), false));

// Tres valores: se añade el vecino de dentro.
test("3 valores: 19 cabe", () => assert.equal(cabeEnPagina(19), true));
