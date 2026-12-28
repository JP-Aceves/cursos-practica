import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { secreto } from '../src/config.ts';

afterEach(() => vi.unstubAllEnvs()); // devuelve el entorno a como estaba

it('un secreto sale de la variable o del fichero NOMBRE_FILE', () => {
  const ruta = join(mkdtempSync(join(tmpdir(), 'secreto-')), 'clave');
  writeFileSync(ruta, 'del-fichero\n');

  vi.stubEnv('PRUEBA_SECRETO', 'de-la-variable');
  expect(secreto('PRUEBA_SECRETO')).toBe('de-la-variable');

  vi.stubEnv('PRUEBA_SECRETO_FILE', ruta);
  expect(secreto('PRUEBA_SECRETO')).toBe('del-fichero');
});

it('sin variable ni fichero no hay secreto', () => {
  expect(secreto('PRUEBA_SECRETO_QUE_NO_EXISTE')).toBeUndefined();
});
