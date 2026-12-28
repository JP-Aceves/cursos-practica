import * as z from 'zod';
import { NuevaSugerencia } from '../shared/sugerencias.ts';

function esValida(cuerpo: unknown): boolean {
  return typeof cuerpo === 'object' && cuerpo !== null && 'titulo' in cuerpo;
}

const cuerpo: unknown = JSON.parse('{"titulo":"  ","etiquetas":null}');
console.log('Antes, esValida:', esValida(cuerpo));

const resultado = NuevaSugerencia.safeParse(cuerpo);
console.log('Después, success:', resultado.success);
if (!resultado.success) {
  console.log(z.prettifyError(resultado.error));
  console.log(resultado.error.issues.map((i) => ({ code: i.code, path: i.path, message: i.message })));
}
