import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { pool } from '../src/db.ts';
import { arrancar, Cliente } from '../soporte/ayuda.ts';

let api: Awaited<ReturnType<typeof arrancar>>;
before(async () => {
  process.env.ORIGENES_PERMITIDOS = 'https://tienda.example';
  api = await arrancar();
});
after(async () => { await api.cerrar(); await pool.end(); });

test('Helmet pone sus cabeceras y no queda X-Powered-By', async () => {
  const r = await new Cliente(api.url).pedir('GET', '/health');
  assert.equal(r.cabeceras.get('x-powered-by'), null);
  assert.equal(r.cabeceras.get('x-content-type-options'), 'nosniff');
  assert.equal(r.cabeceras.get('strict-transport-security'), 'max-age=31536000; includeSubDomains');
  assert.equal(r.cabeceras.get('x-xss-protection'), '0');
});

test('CORS con credenciales: un origen de la lista, nunca el comodín', async () => {
  const permitido = await fetch(`${api.url}/health`, { headers: { origin: 'https://tienda.example' } });
  assert.equal(permitido.headers.get('access-control-allow-origin'), 'https://tienda.example');
  assert.equal(permitido.headers.get('access-control-allow-credentials'), 'true');
  const ajeno = await fetch(`${api.url}/health`, { headers: { origin: 'https://malo.example' } });
  assert.equal(ajeno.headers.get('access-control-allow-origin'), null);
});

test('una escritura desde un origen ajeno se rechaza antes de mirar la cookie', async () => {
  const r = await fetch(`${api.url}/auth/logout`, { method: 'POST', headers: { origin: 'https://malo.example' } });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).type, 'https://taquilla.example/problemas/origen-no-permitido');
  const propio = await fetch(`${api.url}/auth/logout`, { method: 'POST', headers: { origin: 'https://tienda.example' } });
  assert.equal(propio.status, 401); // pasa el filtro de origen; sin sesión, 401
});
