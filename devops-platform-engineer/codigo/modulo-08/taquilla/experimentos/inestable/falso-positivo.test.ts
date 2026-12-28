import request from 'supertest';
import { expect, it } from 'vitest';
import { crearAppDePrueba } from '../../soporte/ayuda.ts';

it('pasa en falso: pide un 500 y no espera la respuesta', async () => {
  const app = await crearAppDePrueba();
  request(app).get('/health').expect(500).end(() => {}); // ni await ni return
});

it('con await falla como debe: /health da 200, no 500', async () => {
  const app = await crearAppDePrueba();
  await request(app).get('/health').expect(500);
});
