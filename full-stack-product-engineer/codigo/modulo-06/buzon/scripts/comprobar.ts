import { readFile } from 'node:fs/promises';
import * as z from 'zod';
import { Suscripcion } from '../shared/plan.ts';

const ruta = process.argv[2];
if (ruta === undefined) {
  console.error('Uso: node scripts/comprobar.ts <fichero.json>');
  process.exit(1);
}

const dato: unknown = JSON.parse(await readFile(ruta, 'utf8'));
const resultado = Suscripcion.safeParse(dato);

if (resultado.success) {
  console.log('Válida:', resultado.data);
} else {
  console.error(z.prettifyError(resultado.error));
  process.exit(1);
}
