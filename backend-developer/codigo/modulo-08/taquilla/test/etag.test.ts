import { describe, expect, it } from 'vitest';
import { coincideIfMatch, etagDe } from '../src/etag.ts';

describe('etagDe', () => {
  it('es igual para el mismo valor y distinto si cambia un campo', () => {
    expect(etagDe({ id: 1, aforo: 20 })).toBe(etagDe({ id: 1, aforo: 20 }));
    expect(etagDe({ id: 1, aforo: 20 })).not.toBe(etagDe({ id: 1, aforo: 21 }));
  });

  it('va entre comillas y tiene dieciséis caracteres de huella', () => {
    expect(etagDe({ id: 1 })).toMatch(/^"[0-9a-f]{16}"$/);
  });
});

describe('coincideIfMatch', () => {
  const actual = '"abc"';
  it.each([
    ['sin cabecera', undefined, true],
    ['el comodín', '*', true],
    ['el mismo ETag', '"abc"', true],
    ['uno de varios', '"x", "abc"', true],
    ['otro ETag', '"zzz"', false],
    ['un ETag débil', 'W/"abc"', false],
  ])('%s', (_caso, cabecera, esperado) => {
    expect(coincideIfMatch(cabecera, actual)).toBe(esperado);
  });
});
