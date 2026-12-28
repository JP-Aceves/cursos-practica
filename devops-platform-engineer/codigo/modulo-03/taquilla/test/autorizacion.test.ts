import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { pool } from '../src/db.ts';
import {
  crearAppDePrueba, entrarComo, evento, sembrarEvento,
} from '../soporte/ayuda.ts';
import type { App } from '../soporte/ayuda.ts';

let app: App;
let ana: Awaited<ReturnType<typeof entrarComo>>['agente'];
let beto: typeof ana;
let eventoId: number;
let compraDeAna: { id: string };

beforeAll(async () => {
  app = await crearAppDePrueba();
});

const comprar = (
  agente: typeof ana,
  cuerpo: object = { eventoId, cantidad: 1 },
  clave = randomUUID(),
) => agente.post('/compras').set('Idempotency-Key', clave).send(cuerpo);

// Dos usuarios sin relación y una compra de Ana, nuevos en cada test
beforeEach(async () => {
  eventoId = (await sembrarEvento({ nombre: 'Dos usuarios' })).id;
  ana = (await entrarComo(app)).agente;
  beto = (await entrarComo(app)).agente;
  compraDeAna = (await comprar(ana, { eventoId, cantidad: 2 })).body;
});

describe('BOLA: una compra es de su dueño', () => {
  it('el dueño la lee y cada uno ve solo su lista', async () => {
    await ana.get(`/compras/${compraDeAna.id}`).expect(200);
    expect((await ana.get('/compras')).body.items).toHaveLength(1);
    expect((await beto.get('/compras')).body.items).toHaveLength(0);
  });

  it('Beto no puede leer, cambiar ni borrar la de Ana: 404', async () => {
    const ruta = `/compras/${compraDeAna.id}`;
    await beto.get(ruta).expect(404);
    await beto.patch(ruta).send({ email: 'beto@example.com' }).expect(404);
    await beto.delete(ruta).expect(404);
    const { rows } = await pool.query(
      'SELECT email FROM compras WHERE id = $1',
      [compraDeAna.id],
    );
    // y sigue ahí, intacta
    expect(rows[0].email).not.toBe('beto@example.com');
  });

  it('una compra que no existe y una ajena se contestan igual', async () => {
    const ajena = await beto.get(`/compras/${compraDeAna.id}`);
    const nadie = await beto.get(`/compras/${randomUUID()}`);
    expect(ajena.status).toBe(nadie.status);
    expect(ajena.body.detail).toBe(nadie.body.detail);
  });

  it('la clave de idempotencia de Ana no devuelve su compra a Beto', async () => {
    const clave = randomUUID();
    const deAna = await comprar(ana, undefined, clave);
    const deBeto = await comprar(beto, undefined, clave);
    expect(deBeto.status).toBe(201);
    expect(deBeto.body.id).not.toBe(deAna.body.id);
    expect(deBeto.headers['idempotent-replayed']).toBeUndefined();
  });

  it('mass assignment: el cuerpo no puede traer usuarioId ni total', async () => {
    const r = await ana
      .patch(`/compras/${compraDeAna.id}`)
      .send({ email: 'ana@example.com', usuarioId: randomUUID(), totalCentimos: 1 });
    expect(r.status).toBe(422);
    const punteros = r.body.errors.map((e: { pointer: string }) => e.pointer);
    expect(punteros).toEqual(['#/usuarioId', '#/totalCentimos']);
    const compra = await comprar(ana, { eventoId, cantidad: 1, usuarioId: randomUUID() });
    expect(compra.status).toBe(422);
  });

  it('cancelar devuelve las entradas al evento', async () => {
    const vendidas = async () => {
      const { rows } = await pool.query(
        'SELECT vendidas FROM eventos WHERE id = $1',
        [eventoId],
      );
      return rows[0].vendidas;
    };
    const antes = await vendidas();
    const c = (await comprar(ana, { eventoId, cantidad: 3 })).body;
    expect(await vendidas()).toBe(antes + 3);
    await ana.delete(`/compras/${c.id}`).expect(204);
    expect(await vendidas()).toBe(antes);
  });
});

describe('roles: quién puede crear un evento', () => {
  it('sin sesión 401, usuario 403, admin 201', async () => {
    await request(app).post('/eventos').send(evento()).expect(401);
    await ana.post('/eventos').send(evento()).expect(403);
    const { agente: jefe } = await entrarComo(app, 'admin');
    await jefe.post('/eventos').send(evento()).expect(201);
  });

  it('una cabecera que diga «soy admin» no cambia nada', async () => {
    await ana.post('/eventos').set('X-Rol', 'admin').send(evento()).expect(403);
  });
});

// Las rutas protegidas contra cada tipo de visitante, en una tabla
describe('matriz de rutas protegidas', () => {
  const rutas = [
    ['POST', '/eventos', 'admin'],
    ['PUT', '/eventos/1', 'admin'],
    ['DELETE', '/eventos/1', 'admin'],
    ['GET', '/compras', 'sesion'],
    ['POST', '/compras', 'sesion'],
    ['GET', '/auth/yo', 'sesion'],
    ['POST', '/auth/logout', 'sesion'],
  ] as const;
  const soloAdmin = rutas.filter(([, , quien]) => quien === 'admin');

  it.each(rutas)('%s %s sin sesión da 401', async (metodo, ruta) => {
    const res = await request(app)[metodo.toLowerCase() as 'get'](ruta);
    expect(res.status).toBe(401);
  });

  it.each(soloAdmin)('%s %s con un usuario normal da 403', async (metodo, ruta) => {
    const res = await ana[metodo.toLowerCase() as 'get'](ruta);
    expect(res.status).toBe(403);
  });
});
