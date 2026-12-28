import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validarContrasena } from '../src/auth/politica.ts';

test('falla a propósito', () => {
  const resultado = validarContrasena('a'.repeat(14));
  assert.deepEqual(resultado, { valida: false, motivo: 'larga' });
});
