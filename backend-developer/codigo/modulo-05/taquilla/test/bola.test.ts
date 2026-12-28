import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { crearEvento } from '../src/almacen.ts';
import { pool } from '../src/db.ts';
import { arrancar, Cliente, usuarioNuevo } from '../soporte/ayuda.ts';

let api: Awaited<ReturnType<typeof arrancar>>;
let eventoId: number;
let ana: Cliente, beto: Cliente;
let compraDeAna: { id: string };

before(async () => {
  api = await arrancar();
  const e = await crearEvento({
    nombre: 'Dos usuarios', lugar: 'Sala', ciudad: 'Sevilla', fecha: '2027-04-01T20:00:00Z',
    aforo: 20, precioCentimos: 1000, estado: 'publicado', detalles: {},
  });
  eventoId = e.id;
  const [ua, ub] = [await usuarioNuevo(), await usuarioNuevo()];
  [ana, beto] = [new Cliente(api.url), new Cliente(api.url)];
  await ana.entrar(ua.email, ua.clave);
  await beto.entrar(ub.email, ub.clave);
  compraDeAna = (await ana.pedir('POST', '/compras', { eventoId, cantidad: 2 }, { 'Idempotency-Key': randomUUID() })).cuerpo;
});
after(async () => { await api.cerrar(); await pool.end(); });

test('el dueño lee su compra y Ana no ve la de nadie más en su lista', async () => {
  assert.equal((await ana.pedir('GET', `/compras/${compraDeAna.id}`)).status, 200);
  assert.equal((await ana.pedir('GET', '/compras')).cuerpo.items.length, 1);
  assert.equal((await beto.pedir('GET', '/compras')).cuerpo.items.length, 0);
});

test('Beto no puede leer, cambiar ni borrar la compra de Ana: 404 en los tres', async () => {
  const ruta = `/compras/${compraDeAna.id}`;
  const nuevo = { email: 'beto@example.com' };
  assert.equal((await beto.pedir('GET', ruta)).status, 404);
  assert.equal((await beto.pedir('PATCH', ruta, nuevo)).status, 404);
  assert.equal((await beto.pedir('DELETE', ruta)).status, 404);
  const { rows } = await pool.query(
    'SELECT email FROM compras WHERE id = $1', [compraDeAna.id]);
  // y sigue ahí, intacta
  assert.notEqual(rows[0].email, 'beto@example.com');
});

test('una compra que no existe y una ajena se contestan igual', async () => {
  const ajena = await beto.pedir('GET', `/compras/${compraDeAna.id}`);
  const nadie = await beto.pedir('GET', `/compras/${randomUUID()}`);
  assert.equal(ajena.status, nadie.status);
  assert.equal(ajena.cuerpo.detail, nadie.cuerpo.detail);
});

test('la clave de idempotencia de Ana no devuelve su compra a Beto', async () => {
  const clave = randomUUID();
  const deAna = await ana.pedir('POST', '/compras', { eventoId, cantidad: 1 }, { 'Idempotency-Key': clave });
  const deBeto = await beto.pedir('POST', '/compras', { eventoId, cantidad: 1 }, { 'Idempotency-Key': clave });
  assert.equal(deBeto.status, 201);
  assert.notEqual(deBeto.cuerpo.id, deAna.cuerpo.id);
  assert.equal(deBeto.cabeceras.get('idempotent-replayed'), null);
});

test('mass assignment: el cuerpo no puede traer usuarioId, total ni rol', async () => {
  const ruta = `/compras/${compraDeAna.id}`;
  const r = await ana.pedir('PATCH', ruta, { email: 'ana@example.com', usuarioId: randomUUID(), totalCentimos: 1 });
  assert.equal(r.status, 422);
  assert.deepEqual(r.cuerpo.errors.map((e: { pointer: string }) => e.pointer), ['#/usuarioId', '#/totalCentimos']);
  const compra = await ana.pedir('POST', '/compras', { eventoId, cantidad: 1, usuarioId: randomUUID() }, { 'Idempotency-Key': randomUUID() });
  assert.equal(compra.status, 422);
});

test('cancelar devuelve las entradas al evento', async () => {
  const antes = (await pool.query('SELECT vendidas FROM eventos WHERE id = $1', [eventoId])).rows[0].vendidas;
  const c = (await ana.pedir('POST', '/compras', { eventoId, cantidad: 3 }, { 'Idempotency-Key': randomUUID() })).cuerpo;
  assert.equal((await ana.pedir('DELETE', `/compras/${c.id}`)).status, 204);
  const despues = (await pool.query('SELECT vendidas FROM eventos WHERE id = $1', [eventoId])).rows[0].vendidas;
  assert.equal(despues, antes);
});

test('sin sesión no se compra ni se lee: 401', async () => {
  const anonimo = new Cliente(api.url);
  assert.equal((await anonimo.pedir('POST', '/compras', { eventoId, cantidad: 1 }, { 'Idempotency-Key': randomUUID() })).status, 401);
  assert.equal((await anonimo.pedir('GET', `/compras/${compraDeAna.id}`)).status, 401);
});

test('crear un evento exige ser admin: sin sesión 401, usuario 403, admin 201', async () => {
  const datos = { nombre: 'Nuevo', lugar: 'Sala', ciudad: 'Cádiz', fecha: '2027-05-01T20:00:00Z', aforo: 5, precioCentimos: 100 };
  assert.equal((await new Cliente(api.url).pedir('POST', '/eventos', datos)).status, 401);
  assert.equal((await ana.pedir('POST', '/eventos', datos)).status, 403);
  const admin = await usuarioNuevo('admin');
  const jefe = new Cliente(api.url);
  await jefe.entrar(admin.email, admin.clave);
  assert.equal((await jefe.pedir('POST', '/eventos', datos)).status, 201);
});

test('una cabecera que diga «soy admin» no cambia nada', async () => {
  const r = await ana.pedir('POST', '/eventos', { nombre: 'x' }, { 'X-Rol': 'admin' });
  assert.equal(r.status, 403);
});
