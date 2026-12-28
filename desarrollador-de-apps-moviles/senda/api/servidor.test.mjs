import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { servidor } from './servidor.mjs';

let base;
before(() => new Promise((r) => servidor.listen(0, () => { base = `http://localhost:${servidor.address().port}`; r(); })));
after(() => servidor.close());

const reto = (v) => createHash('sha256').update(v).digest('base64url');
async function codigo(verificador) {
  const u = `${base}/entrar?client_id=senda-app&redirect_uri=es.senda.app:/vuelta&code_challenge_method=S256&code_challenge=${reto(verificador)}&state=e1`;
  const r = await fetch(u, { redirect: 'manual' });
  return new URL(r.headers.get('location')).searchParams.get('code');
}
const token = (d) => fetch(`${base}/token`, { method: 'POST', body: new URLSearchParams(d) });
const entrar = async () => (await token({ grant_type: 'authorization_code', code: await codigo('v'.repeat(43)), code_verifier: 'v'.repeat(43) })).json();

test('pagina por cursor hasta que no hay siguiente', async () => {
  let despues = 0, ids = [];
  while (despues !== null) {
    const p = await (await fetch(`${base}/rutas?cuantas=4&despues=${despues}`)).json();
    ids.push(...p.rutas.map((r) => r.id)); despues = p.siguiente;
  }
  assert.deepEqual(ids, [1, 2, 3, 4, 5, 6]);
});
test('si nada ha cambiado, 304 y sin cuerpo', async () => {
  const a = await fetch(`${base}/rutas`);
  const b = await fetch(`${base}/rutas`, { headers: { 'if-none-match': a.headers.get('etag') } });
  assert.equal(b.status, 304); assert.equal((await b.text()).length, 0);
});
test('el código robado no sirve sin el verificador', async () => {
  assert.equal((await token({ grant_type: 'authorization_code', code: await codigo('v'.repeat(43)), code_verifier: 'otro' })).status, 400);
});
test('el refresco vale una vez', async () => {
  const { refresh_token } = await entrar();
  assert.equal((await token({ grant_type: 'refresh_token', refresh_token })).status, 200);
  assert.equal((await token({ grant_type: 'refresh_token', refresh_token })).status, 400);
});
test('mandar dos veces la misma salida deja una', async () => {
  const { access_token } = await entrar();
  const pon = () => fetch(`${base}/salidas/salida-0001`, { method: 'PUT', headers: { authorization: `Bearer ${access_token}` }, body: '{"ruta":1,"minutos":140}' });
  assert.equal((await pon()).status, 201); assert.equal((await pon()).status, 200);
  const l = await (await fetch(`${base}/salidas`, { headers: { authorization: `Bearer ${access_token}` } })).json();
  assert.equal(l.length, 1);
});
test('sin sesión, 401', async () => assert.equal((await fetch(`${base}/salidas`)).status, 401));
