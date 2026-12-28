import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pool } from '../src/db.ts';
import { arrancar } from '../soporte/ayuda.ts';

// Recorre el árbol de rutas de Express y devuelve las que no declaran permiso.
type Manejador = { handle: { permiso?: string } };
type Ruta = { path: string; methods: object; stack: Manejador[] };
type Capa = { route?: Ruta; handle?: { stack?: Capa[] } };

function sinPermiso(capas: Capa[]): string[] {
  return capas.flatMap((capa) => {
    if (capa.route) {
      const { path, methods, stack } = capa.route;
      const declarado = stack.some((m) => m.handle.permiso);
      const verbos = Object.keys(methods).join(',').toUpperCase();
      return declarado ? [] : [`${verbos} ${path}`];
    }
    return capa.handle?.stack ? sinPermiso(capa.handle.stack) : [];
  });
}

test('ninguna ruta se queda sin declarar su permiso', async () => {
  const api = await arrancar();
  const router = api.app.router as unknown as { stack: Capa[] };
  const sueltas = sinPermiso(router.stack);
  await api.cerrar();
  await pool.end();
  assert.deepEqual(sueltas, []);
});
