import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../src/password.ts';

test('la misma contraseña da dos cadenas distintas por la sal', async () => {
  const [a, b] = await Promise.all([hashPassword('123456'), hashPassword('123456')]);
  assert.notEqual(a, b);
});
test('verifica la buena y rechaza la mala', async () => {
  const guardado = await hashPassword('la contraseña buena');
  assert.equal(await verifyPassword('la contraseña buena', guardado), true);
  assert.equal(await verifyPassword('la mala', guardado), false);
});
test('verifica con el coste que lleva guardado la cadena', async () => {
  const vieja = await hashPassword('x'.repeat(20), { memory: 8192, passes: 1, parallelism: 1 });
  assert.match(vieja, /^argon2id\$8192,1,1\$/);
  assert.equal(await verifyPassword('x'.repeat(20), vieja), true);
});
test('una cadena rara no revienta: devuelve false', async () => {
  assert.equal(await verifyPassword('a', 'bcrypt$10$x$y'), false);
  assert.equal(await verifyPassword('a', 'basura'), false);
});
