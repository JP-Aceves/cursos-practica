import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { secreto } from '../src/config.ts';

test('un secreto sale de la variable o del fichero NOMBRE_FILE', () => {
  const carpeta = mkdtempSync(join(tmpdir(), 'secreto-'));
  const ruta = join(carpeta, 'clave');
  writeFileSync(ruta, 'del-fichero\n');
  process.env.PRUEBA_SECRETO = 'de-la-variable';
  assert.equal(secreto('PRUEBA_SECRETO'), 'de-la-variable');
  process.env.PRUEBA_SECRETO_FILE = ruta;
  assert.equal(secreto('PRUEBA_SECRETO'), 'del-fichero');
  delete process.env.PRUEBA_SECRETO_FILE;
  delete process.env.PRUEBA_SECRETO;
  assert.equal(secreto('PRUEBA_SECRETO'), undefined);
});
