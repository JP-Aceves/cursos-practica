import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

export type Nota = { id: string; texto: string; creada: string };

export function resumir(texto: string, max = 20): string {
  return texto.length <= max ? texto : texto.slice(0, max - 1) + '…';
}

export function validarTexto(valor: unknown): string {
  if (typeof valor !== 'string') throw new TextoInvalido('texto debe ser una cadena');
  const texto = valor.trim();
  if (texto === '') throw new TextoInvalido('texto no puede estar vacío');
  if (texto.length > 500) throw new TextoInvalido('texto no puede pasar de 500 caracteres');
  return texto;
}

export class TextoInvalido extends Error {}

export async function leerNotas(ruta: string): Promise<Nota[]> {
  const crudo: unknown = JSON.parse(await readFile(ruta, 'utf8'));
  if (!Array.isArray(crudo)) throw new Error(`${ruta} no es un array`);
  return crudo as Nota[]; // en el módulo 03 se valida con Zod
}

// Dos peticiones que leen, esperan y escriben a la vez se pisarían: una cola las pone en fila
let fila: Promise<unknown> = Promise.resolve();

export function anadirNota(ruta: string, texto: string): Promise<Nota> {
  const trabajo = fila.then(async () => {
    const notas = await leerNotas(ruta);
    const creada = new Date().toISOString();
    const nueva: Nota = { id: randomUUID(), texto, creada };
    await writeFile(ruta, JSON.stringify([...notas, nueva], null, 2));
    return nueva;
  });
  fila = trabajo.catch(() => undefined);
  return trabajo;
}
