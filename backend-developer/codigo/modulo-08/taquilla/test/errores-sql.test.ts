import pg from 'pg';
import { describe, expect, it } from 'vitest';
import { traducirErrorSql } from '../src/errores-sql.ts';

function errorDePg(code: string, constraint?: string): pg.DatabaseError {
  const err = new pg.DatabaseError('texto interno que no debe salir', 0, 'error');
  err.code = code;
  if (constraint) err.constraint = constraint;
  return err;
}

describe('traducirErrorSql', () => {
  it.each([
    ['23505', undefined, 409],
    ['23503', undefined, 422],
    ['23514', 'eventos_vendidas_dentro_del_aforo', 409],
    ['23514', 'eventos_aforo_check', 422],
    ['40001', undefined, 503],
    ['40P01', undefined, 503],
  ])('el código %s (%s) es un %i', (code, restriccion, estado) => {
    expect(traducirErrorSql(errorDePg(code, restriccion))?.status).toBe(estado);
  });

  it('nada de lo que sale lleva el texto interno', () => {
    expect(JSON.stringify(traducirErrorSql(errorDePg('23505')))).not.toContain('texto interno');
  });

  it('lo que no es un error de PostgreSQL no se traduce', () => {
    expect(traducirErrorSql(new Error('otro'))).toBeUndefined();
  });
});
