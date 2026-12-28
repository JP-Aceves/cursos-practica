import assert from 'node:assert/strict';
import { test } from 'node:test';
import { envioEsperado } from '../../src/envio.ts';

test('un socio no paga envío', () => {
  assert.equal(envioEsperado(1200, true), 0);
});

test('un no socio paga 499 por debajo de 5.000 céntimos', () => {
  assert.equal(envioEsperado(4999, false), 499);
});

test('un no socio no paga si llega a 5.000 céntimos', () => {
  assert.equal(envioEsperado(5000, false), 0);
});
