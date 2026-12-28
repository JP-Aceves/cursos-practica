import { describe, expect, it } from 'vitest';
import {
  agruparPorEstado,
  crearBorrador,
  NuevaSugerencia,
  ordenarPorVotos,
  type Sugerencia,
} from './sugerencias.ts';

const original: Sugerencia[] = [
  { id: 'a', titulo: 'Modo oscuro', votos: 4, estado: 'nueva', etiquetas: ['interfaz'] },
  { id: 'b', titulo: 'Exportar a CSV', votos: 9, estado: 'planificada', etiquetas: [] },
  { id: 'c', titulo: 'Atajos de teclado', votos: 4, estado: 'nueva', etiquetas: [] },
];

describe('sugerencias', () => {
  it('ordena por votos sin mutar la entrada', () => {
    const antes = structuredClone(original);
    const ordenadas = ordenarPorVotos(original);
    expect(ordenadas.map((s) => s.id)).toEqual(['b', 'c', 'a']);
    expect(original).toEqual(antes);
  });

  it('agrupa por estado', () => {
    const grupos = agruparPorEstado(original);
    expect(grupos.get('nueva')?.map((s) => s.id)).toEqual(['a', 'c']);
    expect(grupos.get('descartada')).toBeUndefined();
  });

  it('el borrador no comparte las etiquetas con el original', () => {
    const primera = original[0];
    if (primera === undefined) throw new Error('el dato de prueba está vacío');
    const borrador = crearBorrador(primera);
    borrador.etiquetas.push('nueva-etiqueta');
    expect(primera.etiquetas).toEqual(['interfaz']);
  });

  it('una sugerencia nueva exige un título de al menos 3 caracteres', () => {
    const resultado = NuevaSugerencia.safeParse({ titulo: 'a', etiquetas: [] });
    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.issues[0]?.message).toBe('El título necesita al menos 3 caracteres');
    }
  });
});
