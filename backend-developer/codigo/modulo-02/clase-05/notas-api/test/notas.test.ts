import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { CuerpoDemasiadoGrande, leerCuerpo } from '#lib/cuerpo.ts';
import { anadirNota, leerNotas, resumir, TextoInvalido, validarTexto } from '#lib/notas.ts';

test('resumir deja igual un texto corto', () => {
  assert.equal(resumir('hola'), 'hola');
});

test('resumir corta a 20 caracteres con puntos suspensivos', () => {
  const r = resumir('a'.repeat(30));
  assert.equal(r.length, 20);
  assert.ok(r.endsWith('…'));
});

test('validarTexto recorta espacios y rechaza vacío, no cadenas y textos largos', () => {
  assert.equal(validarTexto('  hola  '), 'hola');
  assert.throws(() => validarTexto('   '), TextoInvalido);
  assert.throws(() => validarTexto(42), TextoInvalido);
  assert.throws(() => validarTexto('x'.repeat(501)), TextoInvalido);
});

test('leerCuerpo junta los trozos y respeta el límite', async () => {
  assert.equal((await leerCuerpo(Readable.from([Buffer.from('ab'), Buffer.from('cd')]))).toString(), 'abcd');
  await assert.rejects(leerCuerpo(Readable.from([Buffer.alloc(8)]), 4), CuerpoDemasiadoGrande);
});

test('anadirNota guarda en disco y 20 altas a la vez no se pisan', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'notas-'));
  t.after(() => rm(dir, { recursive: true }));
  const ruta = join(dir, 'notas.json');
  await writeFile(ruta, '[]');

  await Promise.all(Array.from({ length: 20 }, (_, i) => anadirNota(ruta, `nota ${i}`)));

  const notas = await leerNotas(ruta);
  assert.equal(notas.length, 20);
  assert.equal(new Set(notas.map((n) => n.id)).size, 20);
  assert.equal(JSON.parse(await readFile(ruta, 'utf8')).length, 20);
});
