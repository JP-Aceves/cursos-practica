import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { arrancarEmisor } from '../src/emisor.ts';

let cerrarEmisor: () => void, cerrarApi: () => void, url: string, accessToken: string, idToken: string;

before(async () => {
  const emisor = await arrancarEmisor(4100);
  process.env.EMISOR = emisor.base;
  const { exigirBearer } = await import('../src/bearer.ts'); // lee EMISOR al cargarse
  const app = express();
  app.get('/yo', exigirBearer, (_req, res) => res.json({ sub: res.locals.usuario.id }));
  const servidor = app.listen(0);
  url = `http://localhost:${(servidor.address() as AddressInfo).port}`;
  cerrarEmisor = emisor.cerrar; cerrarApi = () => servidor.close();

  // Un código y su canje, con PKCE, para tener tokens reales
  const { createHash, randomBytes } = await import('node:crypto');
  const verifier = randomBytes(32).toString('base64url');
  const a = new URL(`${emisor.base}/authorize`);
  Object.entries({ response_type: 'code', client_id: 'c', redirect_uri: 'http://localhost:3000/cb', state: 's', nonce: 'n',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256' })
    .forEach(([k, v]) => a.searchParams.set(k, v));
  const code = new URL((await fetch(a, { redirect: 'manual' })).headers.get('location')!).searchParams.get('code')!;
  const t = await (await fetch(`${emisor.base}/token`, { method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, code_verifier: verifier }) })).json();
  accessToken = t.access_token; idToken = t.id_token;
});
after(() => { cerrarEmisor(); cerrarApi(); });

test('sin cabecera: 401', async () => {
  assert.equal((await fetch(`${url}/yo`)).status, 401);
});
test('con el access token del emisor: 200 y el sub', async () => {
  const r = await fetch(`${url}/yo`, { headers: { authorization: `Bearer ${accessToken}` } });
  assert.deepEqual([r.status, await r.json()], [200, { sub: 'usuario-42' }]);
});
test('con el ID token, que es para el cliente y no para la API: 401', async () => {
  const r = await fetch(`${url}/yo`, { headers: { authorization: `Bearer ${idToken}` } });
  assert.equal(r.status, 401);
  assert.equal(r.headers.get('www-authenticate'), 'Bearer error="invalid_token"');
});
test('con un token manipulado: 401', async () => {
  const r = await fetch(`${url}/yo`, { headers: { authorization: `Bearer ${accessToken.slice(0, -4)}AAAA` } });
  assert.equal(r.status, 401);
});
