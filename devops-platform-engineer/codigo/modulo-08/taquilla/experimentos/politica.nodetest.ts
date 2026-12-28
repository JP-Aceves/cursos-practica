import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validarContrasena } from '../src/auth/politica.ts';

test('acepta una frase larga sin símbolos', () => {
  const frase = 'una frase larga para entrar';
  assert.deepEqual(validarContrasena(frase), { valida: true });
});

test('rechaza catorce caracteres', () => {
  const resultado = validarContrasena('a'.repeat(14));
  assert.deepEqual(resultado, { valida: false, motivo: 'corta' });
});

test('rechaza una filtrada con otras mayúsculas', () => {
  const resultado = validarContrasena('PassWord1234567');
  assert.deepEqual(resultado, { valida: false, motivo: 'filtrada' });
});
