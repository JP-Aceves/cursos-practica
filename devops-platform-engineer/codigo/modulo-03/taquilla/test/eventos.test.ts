import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  crearAppDePrueba, entrarComo, evento, sembrarEvento,
} from '../soporte/ayuda.ts';
import type { App } from '../soporte/ayuda.ts';

let app: App;
let admin: Awaited<ReturnType<typeof entrarComo>>['agente'];

beforeAll(async () => {
  app = await crearAppDePrueba();
});
beforeEach(async () => {
  admin = (await entrarComo(app, 'admin')).agente;
});

const punteros = (res: { body: { errors: { pointer: string }[] } }) =>
  res.body.errors.map((e) => e.pointer);

describe('POST /eventos', () => {
  it('crea el evento: 201, Location y ETag', async () => {
    const res = await admin.post('/eventos').send(evento()).expect(201);
    expect(res.headers.location).toBe(`/eventos/${res.body.id}`);
    expect(res.headers.etag).toMatch(/^"[0-9a-f]{16}"$/);
    expect(res.body).toMatchObject({
      nombre: 'Concierto', vendidas: 0, estado: 'publicado',
    });
  });

  it.each([
    ['sin nombre', { nombre: '' }, '#/nombre'],
    ['aforo cero', { aforo: 0 }, '#/aforo'],
    ['precio con decimales', { precioCentimos: 10.5 }, '#/precioCentimos'],
    ['un campo desconocido', { vendidas: 5 }, '#/vendidas'],
  ])('422 con %s, y el puntero dice dónde', async (_caso, cambio, puntero) => {
    const res = await admin.post('/eventos').send(evento(cambio)).expect(422);
    expect(punteros(res)).toContain(puntero);
  });

  it('400 con un cuerpo que no es JSON', async () => {
    await admin
      .post('/eventos')
      .set('Content-Type', 'application/json')
      .send('{no es json')
      .expect(400);
  });
});

describe('GET /eventos/:id', () => {
  it('devuelve el evento y 304 si el ETag no ha cambiado', async () => {
    const { id } = await sembrarEvento();
    const primera = await request(app).get(`/eventos/${id}`).expect(200);
    await request(app)
      .get(`/eventos/${id}`)
      .set('If-None-Match', primera.headers.etag!)
      .expect(304);
  });

  it.each(['9999', '0', 'abc'])('404 con el id %s', async (id) => {
    await request(app).get(`/eventos/${id}`).expect(404);
  });
});

describe('PUT /eventos/:id', () => {
  it('con el ETag viejo da 412 y con el vigente cambia el evento', async () => {
    const creado = await admin.post('/eventos').send(evento()).expect(201);
    const ruta = `/eventos/${creado.body.id}`;
    const etag = creado.headers.etag!;
    await admin.put(ruta).set('If-Match', etag).send(evento({ aforo: 30 })).expect(200);
    await admin.put(ruta).set('If-Match', etag).send(evento({ aforo: 40 })).expect(412);
  });

  it('bajar el aforo por debajo de lo vendido da 409', async () => {
    const e = await sembrarEvento({ aforo: 10 });
    const { agente } = await entrarComo(app);
    await agente
      .post('/compras')
      .set('Idempotency-Key', 'clave-de-prueba-1')
      .send({ eventoId: e.id, cantidad: 5 })
      .expect(201);
    await admin.put(`/eventos/${e.id}`).send(evento({ aforo: 2 })).expect(409);
  });
});

describe('DELETE /eventos/:id', () => {
  it('borra un evento sin ventas, y uno con ventas da 409', async () => {
    const libre = await sembrarEvento();
    await admin.delete(`/eventos/${libre.id}`).expect(204);
    await request(app).get(`/eventos/${libre.id}`).expect(404);

    const vendido = await sembrarEvento();
    const { agente } = await entrarComo(app);
    await agente
      .post('/compras')
      .set('Idempotency-Key', 'clave-de-prueba-2')
      .send({ eventoId: vendido.id, cantidad: 1 })
      .expect(201);
    await admin.delete(`/eventos/${vendido.id}`).expect(409);
  });

  it('404 si no existe', async () => {
    await admin.delete('/eventos/9999').expect(404);
  });
});

describe('GET /eventos', () => {
  it('filtra por ciudad y pagina con cursor', async () => {
    await sembrarEvento({ nombre: 'A', ciudad: 'Cádiz', fecha: '2027-01-01T20:00:00Z' });
    await sembrarEvento({ nombre: 'B', ciudad: 'Cádiz', fecha: '2027-01-02T20:00:00Z' });
    await sembrarEvento({ nombre: 'C', ciudad: 'Sevilla', fecha: '2027-01-03T20:00:00Z' });
    const consulta = { ciudad: 'Cádiz', limit: 1, desde: '2026-12-31T00:00:00Z' };
    const nombres = (r: { body: { items: { nombre: string }[] } }) =>
      r.body.items.map((e) => e.nombre);
    const primera = await request(app).get('/eventos').query(consulta).expect(200);
    expect(nombres(primera)).toEqual(['A']);
    const segunda = await request(app)
      .get('/eventos')
      .query({ ...consulta, cursor: primera.body.nextCursor })
      .expect(200);
    expect(nombres(segunda)).toEqual(['B']);
    expect(segunda.body.nextCursor).toBeNull();
  });

  it('422 con un limit fuera de rango y con un cursor roto', async () => {
    await request(app).get('/eventos?limit=0').expect(422);
    await request(app).get('/eventos?cursor=basura').expect(422);
  });
});
