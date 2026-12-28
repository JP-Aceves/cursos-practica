import { readFileSync } from 'node:fs';

// Un secreto llega como variable (NOMBRE) o como fichero (NOMBRE_FILE).
export function secreto(nombre: string): string | undefined {
  const ruta = process.env[`${nombre}_FILE`];
  return ruta ? readFileSync(ruta, 'utf8').trim() : process.env[nombre];
}
