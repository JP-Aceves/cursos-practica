// Política de contraseñas según NIST SP 800-63B-4 (3.1.1.2): longitud, lista de filtradas, sin reglas de composición.
export type Resultado = { valida: true } | { valida: false; motivo: 'corta' | 'larga' | 'filtrada' };

// 15 si la contraseña es el único factor; se aceptan al menos 64.
const MINIMO = 15;
const MAXIMO = 64;
// En producción la lista es la de un conjunto grande de contraseñas filtradas; aquí, unas pocas.
const FILTRADAS = new Set(['password1234567', '123456789012345',
  'qwertyuiopasdfg', 'contraseña123456']);

export function validarContrasena(plana: string): Resultado {
  const largo = [...plana].length; // caracteres, no unidades UTF-16
  if (largo < MINIMO) return { valida: false, motivo: 'corta' };
  if (largo > MAXIMO) return { valida: false, motivo: 'larga' };
  if (FILTRADAS.has(plana.toLowerCase()))
    return { valida: false, motivo: 'filtrada' };
  return { valida: true };
}
