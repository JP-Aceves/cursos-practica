import request from 'supertest';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { crearAppDePrueba } from '../soporte/ayuda.ts';
import type { App } from '../soporte/ayuda.ts';

let app: App;
beforeAll(async () => {
  vi.stubEnv('ORIGENES_PERMITIDOS', 'https://tienda.example'); // endurecer() lo lee al crear la app
  app = await crearAppDePrueba();
});

describe('cabeceras y origen', () => {
  it('Helmet pone sus cabeceras y no queda X-Powered-By', async () => {
    const { headers } = await request(app).get('/health');
    expect(headers['x-powered-by']).toBeUndefined();
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['strict-transport-security']).toBe('max-age=31536000; includeSubDomains');
    expect(headers['x-xss-protection']).toBe('0');
  });

  it('CORS con credenciales: un origen de la lista, nunca el comodín', async () => {
    const permitido = await request(app).get('/health').set('Origin', 'https://tienda.example');
    expect(permitido.headers['access-control-allow-origin']).toBe('https://tienda.example');
    expect(permitido.headers['access-control-allow-credentials']).toBe('true');
    const ajeno = await request(app).get('/health').set('Origin', 'https://malo.example');
    expect(ajeno.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('una escritura desde un origen ajeno se rechaza antes de mirar la cookie', async () => {
    const r = await request(app).post('/auth/logout').set('Origin', 'https://malo.example');
    expect(r.status).toBe(403);
    expect(r.body.type).toBe('https://taquilla.example/problemas/origen-no-permitido');
    await request(app).post('/auth/logout').set('Origin', 'https://tienda.example').expect(401); // pasa el filtro; sin sesión, 401
  });
});
