import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarContrasena } from '../src/politica.ts';

test('acepta una frase larga sin mayúsculas ni símbolos', () => {
  assert.deepEqual(validarContrasena('el tren sale del andén dos'), { valida: true });
});
test('rechaza la corta aunque tenga de todo', () => {
  assert.deepEqual(validarContrasena('Ab1$xY9!'), { valida: false, motivo: 'corta' });
});
test('rechaza una de la lista de filtradas, aunque cumpla la longitud', () => {
  assert.deepEqual(validarContrasena('Password1234567'), { valida: false, motivo: 'filtrada' });
});
test('cuenta caracteres, no unidades UTF-16', () => {
  assert.deepEqual(validarContrasena('🎟'.repeat(15)), { valida: true });
});
test('no pasa de 64 caracteres', () => {
  assert.deepEqual(validarContrasena('a'.repeat(65)), { valida: false, motivo: 'larga' });
});
