import type { Clasificador } from '../clasificacion/reglas.ts';
import { clasificarConModelo } from './clasificar.ts';
import { modeloDeClasificacion } from './modelo.ts';

// El clasificador de producción: el modelo se crea en cada llamada, no al importar el fichero.
export const clasificadorConModelo: Clasificador = (titulo) => clasificarConModelo(modeloDeClasificacion(), titulo);
