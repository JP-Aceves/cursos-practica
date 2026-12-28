import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gastarEnMemoria } from '../src/limitador-cubo.ts';

test('el cubo deja pasar la ráfaga y después al ritmo de recarga', () => {
  const clave = 'cliente-a';
  let permitidas = 0;
  for (let i = 0; i < 25; i++) if (gastarEnMemoria(clave, 20, 5, 1_000).permitido) permitidas++;
  assert.equal(permitidas, 20);
  // Pasa 1 s: entran 5 fichas
  let despues = 0;
  for (let i = 0; i < 10; i++) if (gastarEnMemoria(clave, 20, 5, 2_000).permitido) despues++;
  assert.equal(despues, 5);
});

test('cada cliente tiene su cubo', () => {
  for (let i = 0; i < 20; i++) gastarEnMemoria('b', 20, 5, 0);
  assert.equal(gastarEnMemoria('b', 20, 5, 0).permitido, false);
  assert.equal(gastarEnMemoria('c', 20, 5, 0).permitido, true);
});
