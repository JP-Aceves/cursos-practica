import type { Clasificacion } from '../../shared/sugerencias.ts';

// Quien clasifica una sugerencia: hoy, unas reglas; en la clase siguiente, un modelo de lenguaje.
export type Clasificador = (titulo: string) => Promise<Clasificacion>;

const REGLAS: Array<{ categoria: Clasificacion['categoria']; urgencia: 1 | 2 | 3; palabras: string[] }> = [
  { categoria: 'error', urgencia: 3, palabras: ['error', 'falla', 'no funciona', 'roto', 'se cae'] },
  { categoria: 'rendimiento', urgencia: 2, palabras: ['lento', 'tarda', 'tarde', 'carga'] },
  { categoria: 'diseno', urgencia: 1, palabras: ['oscuro', 'color', 'diseño', 'botón', 'letra'] },
  { categoria: 'funcionalidad', urgencia: 1, palabras: ['exportar', 'importar', 'añadir', 'permitir', 'integrar', 'avisar'] },
];

export const clasificarPorReglas: Clasificador = async (titulo) => {
  const minusculas = titulo.toLowerCase();
  const regla = REGLAS.find((candidata) => candidata.palabras.some((palabra) => minusculas.includes(palabra)));
  return {
    categoria: regla?.categoria ?? 'otro',
    urgencia: regla?.urgencia ?? 1,
    resumen: titulo.slice(0, 200),
  };
};
