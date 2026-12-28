import { test } from "node:test";
import assert from "node:assert/strict";
import { totalConCupon } from "./descuento-corto.ts";

test("con cupón y pedido grande se aplica el 10 %", () => {
  assert.equal(totalConCupon(4000, true), 3600);
});
