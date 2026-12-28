import maximo, { media, PI_APROX } from './modulos/estadisticas.ts';
import * as stats from './modulos/estadisticas.ts';
import { readFile } from 'node:fs/promises';

console.log(media([2, 4, 9]), maximo([2, 4, 9]), PI_APROX);
console.log(Object.keys(stats), typeof readFile);
