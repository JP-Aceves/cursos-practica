import type { z } from 'zod';
import { problemas } from './errores.ts';

type Origen = 'cuerpo' | 'consulta';

// Un puntero JSON en forma de fragmento: #/aforo. La raíz es #.
const puntero = (ruta: PropertyKey[]) =>
  '#' + ruta.map((parte) => '/' + String(parte)).join('');

export function validar<T extends z.ZodType>(
  esquema: T,
  datos: unknown,
  origen: Origen = 'cuerpo',
): z.infer<T> {
  const resultado = esquema.safeParse(datos);
  if (resultado.success) return resultado.data;
  // El cuerpo se señala con un puntero; un parámetro de la URL, por su nombre.
  const donde = (ruta: PropertyKey[]) =>
    origen === 'cuerpo'
      ? { pointer: puntero(ruta) }
      : { parameter: ruta.map(String).join('.') };
  const errors = resultado.error.issues.flatMap((fallo) =>
    fallo.code === 'unrecognized_keys'
      ? fallo.keys.map((clave) => ({
          ...donde([...fallo.path, clave]),
          detail: 'Campo no admitido',
        }))
      : [{ ...donde(fallo.path), detail: fallo.message }],
  );
  throw problemas.validacion(errors);
}
