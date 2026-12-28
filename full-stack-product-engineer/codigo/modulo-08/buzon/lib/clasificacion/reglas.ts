import type { Clasificacion } from '../../shared/sugerencias.ts';

export type Respuesta = {
  clasificacion: Clasificacion;
  tokens: { entrada: number; salida: number };
};

// Quien clasifica una sugerencia: unas reglas, o un modelo de lenguaje. Mismo contrato.
export type Clasificador = (titulo: string) => Promise<Respuesta>;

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
    clasificacion: {
      categoria: regla?.categoria ?? 'otro',
      urgencia: regla?.urgencia ?? 1,
      resumen: titulo.slice(0, 200),
    },
    tokens: { entrada: 0, salida: 0 },
  };
};
