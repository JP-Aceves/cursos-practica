import assert from 'node:assert/strict';
import { test } from 'node:test';
import pg from 'pg';
import { traducirErrorSql } from '../src/errores-sql.ts';

function errorDePg(code: string, constraint?: string): pg.DatabaseError {
  const err = new pg.DatabaseError('texto interno que no debe salir', 0, 'error');
  err.code = code;
  if (constraint) err.constraint = constraint;
  return err;
}

test('23505 es 409', () => {
  assert.equal(traducirErrorSql(errorDePg('23505'))?.status, 409);
});

test('23503 es 422', () => {
  assert.equal(traducirErrorSql(errorDePg('23503'))?.status, 422);
});

test('el CHECK del aforo es 409 y cualquier otro CHECK es 422', () => {
  assert.equal(traducirErrorSql(errorDePg('23514', 'eventos_vendidas_dentro_del_aforo'))?.status, 409);
  assert.equal(traducirErrorSql(errorDePg('23514', 'eventos_aforo_check'))?.status, 422);
});

test('40001 y 40P01 son 503', () => {
  assert.equal(traducirErrorSql(errorDePg('40001'))?.status, 503);
  assert.equal(traducirErrorSql(errorDePg('40P01'))?.status, 503);
});

test('nada de lo que sale lleva el texto interno', () => {
  const t = traducirErrorSql(errorDePg('23505'));
  assert.ok(!JSON.stringify(t).includes('texto interno'));
});

test('lo que no es un error de PostgreSQL no se traduce', () => {
  assert.equal(traducirErrorSql(new Error('otro')), undefined);
});
