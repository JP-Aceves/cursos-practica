import { describe, expect, it } from 'vitest';
import { crearCursor, leerCursor } from '../src/cursor.ts';

describe('cursor', () => {
  it('lo que se crea se lee igual', () => {
    const fecha = new Date('2027-01-01T20:00:00Z');
    expect(leerCursor(crearCursor({ fecha, id: 7 }))).toEqual({ fecha: fecha.toISOString(), id: 7 });
  });

  it.each(['basura', '', Buffer.from('{"id":1}').toString('base64url')])('rechaza «%s» con un 422', (texto) => {
    expect(() => leerCursor(texto)).toThrowError(expect.objectContaining({ status: 422 }));
  });
});
