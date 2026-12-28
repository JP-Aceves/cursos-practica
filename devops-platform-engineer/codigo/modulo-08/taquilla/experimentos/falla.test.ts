import { expect, it } from 'vitest';
import { validarContrasena } from '../src/auth/politica.ts';

it('falla a propósito', () => {
  const resultado = validarContrasena('a'.repeat(14));
  expect(resultado).toEqual({ valida: false, motivo: 'larga' });
});
