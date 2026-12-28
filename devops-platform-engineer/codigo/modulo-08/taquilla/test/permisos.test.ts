import { expect, it } from 'vitest';
import { crearAppDePrueba } from '../soporte/ayuda.ts';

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

it('ninguna ruta se queda sin declarar su permiso', async () => {
  const app = await crearAppDePrueba();
  const router = app.router as unknown as { stack: Capa[] };
  expect(sinPermiso(router.stack)).toEqual([]);
});
