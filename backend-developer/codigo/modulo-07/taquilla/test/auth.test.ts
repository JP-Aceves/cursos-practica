import '../soporte/sesiones-en-postgres.ts';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { pool } from '../src/db.ts';
import { arrancar, Cliente, CLAVE, usuarioNuevo } from '../soporte/ayuda.ts';

let api: Awaited<ReturnType<typeof arrancar>>;
before(async () => { api = await arrancar(); });
after(async () => { await api.cerrar(); await pool.end(); });

test('registro: 201, correo normalizado y nunca devuelve el hash', async () => {
  const c = new Cliente(api.url);
  const r = await c.pedir('POST', '/auth/registro', { email: `  Nuevo${Date.now()}@Example.com `, contrasena: CLAVE });
  assert.equal(r.status, 201);
  assert.match(r.cuerpo.email, /^nuevo\d+@example\.com$/);
  assert.equal(r.cuerpo.rol, 'usuario');
  assert.equal(JSON.stringify(r.cuerpo).includes('argon2id'), false);
});

test('registro: la política rechaza una contraseña corta o filtrada, y un rol no se puede pedir', async () => {
  const c = new Cliente(api.url);
  const corta = await c.pedir('POST', '/auth/registro', { email: 'a1@example.com', contrasena: 'Ab1$xY9!' });
  assert.deepEqual([corta.status, corta.cuerpo.errors[0].pointer], [422, '#/contrasena']);
  const filtrada = await c.pedir('POST', '/auth/registro', { email: 'a2@example.com', contrasena: 'password1234567' });
  assert.equal(filtrada.cuerpo.errors[0].detail, 'Es una contraseña conocida: elige otra');
  const rol = await c.pedir('POST', '/auth/registro', { email: 'a3@example.com', contrasena: CLAVE, rol: 'admin' });
  assert.deepEqual([rol.status, rol.cuerpo.errors[0].pointer], [422, '#/rol']);
});

test('registro: un correo repetido da 409', async () => {
  const u = await usuarioNuevo();
  const r = await new Cliente(api.url).pedir('POST', '/auth/registro', { email: u.email, contrasena: CLAVE });
  assert.equal(r.status, 409);
});

test('login: cookie con sus atributos, /auth/yo y logout que borra la fila', async () => {
  const u = await usuarioNuevo();
  const res = await fetch(`${api.url}/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: u.email, contrasena: u.clave }),
  });
  const cookie = res.headers.getSetCookie()[0]!;
  assert.match(cookie, /^__Host-sid=[\w-]{22}\.[\w-]{43}; Path=\/; HttpOnly; Secure; SameSite=Strict$/);

  const c = new Cliente(api.url);
  await c.entrar(u.email, u.clave);
  assert.equal((await c.pedir('GET', '/auth/yo')).cuerpo.email, u.email);
  const antes = await pool.query('SELECT count(*)::int AS n FROM sesiones WHERE usuario_id = $1', [u.id]);
  assert.equal((await c.pedir('POST', '/auth/logout')).status, 204);
  const despues = await pool.query('SELECT count(*)::int AS n FROM sesiones WHERE usuario_id = $1', [u.id]);
  assert.deepEqual([antes.rows[0].n, despues.rows[0].n], [2, 1]); // la de fetch sigue, la del cliente no
  assert.equal((await c.pedir('GET', '/auth/yo')).status, 401);
});

test('login: usuario inexistente y contraseña mala dan exactamente la misma respuesta', async () => {
  const u = await usuarioNuevo();
  const c = new Cliente(api.url);
  const mala = await c.pedir('POST', '/auth/login', { email: u.email, contrasena: 'no es esta' });
  const nadie = await c.pedir('POST', '/auth/login', { email: 'nadie@example.com', contrasena: 'no es esta' });
  assert.equal(mala.status, 401);
  const sinId = ({ requestId, ...resto }: Record<string, unknown>) => resto;
  assert.deepEqual(sinId(mala.cuerpo), sinId(nadie.cuerpo));
});

test('cada login crea una sesión nueva y cierra la anterior del mismo navegador', async () => {
  const u = await usuarioNuevo();
  const c = new Cliente(api.url);
  await c.entrar(u.email, u.clave);
  const primera = c.cookie;
  await c.entrar(u.email, u.clave);
  assert.notEqual(c.cookie, primera);
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM sesiones WHERE usuario_id = $1', [u.id]);
  assert.equal(rows[0].n, 1);
});

test('caducan por inactividad y en absoluto', async () => {
  const u = await usuarioNuevo();
  const c = new Cliente(api.url);
  await c.entrar(u.email, u.clave);
  await pool.query("UPDATE sesiones SET ultimo_uso = now() - interval '31 minutes' WHERE usuario_id = $1", [u.id]);
  assert.equal((await c.pedir('GET', '/auth/yo')).status, 401);
  await c.entrar(u.email, u.clave);
  await pool.query("UPDATE sesiones SET expira_en = now() - interval '1 second' WHERE usuario_id = $1", [u.id]);
  assert.equal((await c.pedir('GET', '/auth/yo')).status, 401);
});

test('una cookie con el secreto cambiado no entra', async () => {
  const u = await usuarioNuevo();
  const c = new Cliente(api.url);
  await c.entrar(u.email, u.clave);
  c.cookie = c.cookie.slice(0, -3) + 'AAA';
  assert.equal((await c.pedir('GET', '/auth/yo')).status, 401);
});

test('cambiar la contraseña cierra las demás sesiones y conserva la actual', async () => {
  const u = await usuarioNuevo();
  const a = new Cliente(api.url), b = new Cliente(api.url);
  await a.entrar(u.email, u.clave);
  await b.entrar(u.email, u.clave);
  const r = await a.pedir('POST', '/auth/contrasena', { actual: u.clave, nueva: 'otra frase bien larga y distinta' });
  assert.equal(r.status, 204);
  assert.equal((await a.pedir('GET', '/auth/yo')).status, 200);
  assert.equal((await b.pedir('GET', '/auth/yo')).status, 401);
  await assert.rejects(new Cliente(api.url).entrar(u.email, u.clave));
});

test('un hash de menos coste se rehace en el siguiente login correcto', async () => {
  const { hashPassword } = await import('../src/auth/password.ts');
  const u = await usuarioNuevo();
  const viejo = await hashPassword(u.clave, { memory: 8192, passes: 1, parallelism: 1 });
  await pool.query('UPDATE usuarios SET password_hash = $2 WHERE id = $1', [u.id, viejo]);
  await new Cliente(api.url).entrar(u.email, u.clave);
  const { rows } = await pool.query('SELECT password_hash FROM usuarios WHERE id = $1', [u.id]);
  assert.match(rows[0].password_hash, /^argon2id\$19456,2,1\$/);
});
