import type { z } from 'zod';
import { problemas } from './errores.ts';

// Un puntero JSON en forma de fragmento: #/aforo. La raíz es #.
const puntero = (ruta: PropertyKey[]) =>
  '#' + ruta.map((parte) => '/' + String(parte)).join('');

export function validar<T extends z.ZodType>(
  esquema: T,
  datos: unknown,
): z.infer<T> {
  const resultado = esquema.safeParse(datos);
  if (resultado.success) return resultado.data;
  const errors = resultado.error.issues.flatMap((fallo) =>
    fallo.code === 'unrecognized_keys'
      ? fallo.keys.map((clave) => ({
          pointer: puntero([...fallo.path, clave]),
          detail: 'Campo no admitido',
        }))
      : [{ pointer: puntero(fallo.path), detail: fallo.message }],
  );
  throw problemas.validacion(errors);
}
