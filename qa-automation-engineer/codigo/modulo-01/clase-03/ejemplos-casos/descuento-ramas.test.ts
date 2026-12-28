import { test } from "node:test";
import assert from "node:assert/strict";
import { totalConCupon } from "./descuento.ts";

test("con cupón y pedido grande se aplica el 10 %", () => {
  assert.equal(totalConCupon(4000, true), 3600);
});

test("con cupón y pedido pequeño no se aplica", () => {
  assert.equal(totalConCupon(2999, true), 2999);
});

test("sin cupón no se aplica", () => {
  assert.equal(totalConCupon(4000, false), 4000);
});
