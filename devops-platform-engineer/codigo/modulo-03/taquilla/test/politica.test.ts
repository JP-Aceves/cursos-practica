import { describe, expect, it } from 'vitest';
import { validarContrasena } from '../src/auth/politica.ts';

const valida = { valida: true };

describe('validarContrasena', () => {
  it('acepta una frase larga sin símbolos', () => {
    const frase = 'una frase larga para entrar';
    expect(validarContrasena(frase)).toEqual(valida);
  });

  it.each([
    ['catorce caracteres', 'a'.repeat(14), 'corta'],
    ['sesenta y cinco caracteres', 'a'.repeat(65), 'larga'],
    ['una filtrada, con otras mayúsculas', 'PassWord1234567', 'filtrada'],
  ])('rechaza %s', (_caso, contrasena, motivo) => {
    const resultado = validarContrasena(contrasena);
    expect(resultado).toEqual({ valida: false, motivo });
  });

  it('cuenta caracteres y no unidades UTF-16', () => {
    // quince letras de otro plano de Unicode: quince caracteres y
    // treinta unidades de UTF-16
    expect(validarContrasena('𝒜'.repeat(15))).toEqual(valida);
  });
});
