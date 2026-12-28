import { conServidor } from '../datos/api';
import { RUTAS } from '../datos/ruta';

const responde = (estado: number, cuerpo: unknown) =>
  ({ ok: estado < 400, status: estado, json: async () => (typeof cuerpo === 'string' ? JSON.parse(cuerpo) : cuerpo) });
const mandan = (...r: unknown[]) => {
  const f = jest.fn();
  r.forEach((x) => (x instanceof Error ? f.mockRejectedValueOnce(x) : f.mockResolvedValueOnce(x)));
  globalThis.fetch = f as unknown as typeof fetch;
};
const repo = conServidor('https://api.senda.test');

test('pide páginas hasta que no hay más', async () => {
  mandan(responde(200, { rutas: RUTAS.slice(0, 4), siguiente: 4 }), responde(200, { rutas: RUTAS.slice(4), siguiente: null }));
  expect(await repo.rutas()).toEqual(RUTAS);
});

test('cada fallo tiene su nombre', async () => {
  mandan(new TypeError('Network request failed'));
  await expect(repo.rutas()).rejects.toMatchObject({ motivo: 'sin-red' });
  mandan(responde(500, {}));
  await expect(repo.rutas()).rejects.toMatchObject({ motivo: 'servidor', estado: 500 });
  mandan(responde(200, '<h1>Portal de la cafetería</h1>'));
  await expect(repo.rutas()).rejects.toMatchObject({ motivo: 'datos' });
});

test('una dificultad que no existe se ve aquí y no en la pantalla', async () => {
  mandan(responde(200, { rutas: [{ ...RUTAS[0], dificultad: 'extrema' }], siguiente: null }));
  await expect(repo.rutas()).rejects.toMatchObject({ motivo: 'datos' });
});
