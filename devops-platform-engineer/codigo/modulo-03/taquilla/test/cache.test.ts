import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { redisCache } from '../src/redis.ts';
import { crearAppDePrueba, entrarComo, evento } from '../soporte/ayuda.ts';
import type { App } from '../soporte/ayuda.ts';

let app: App;
beforeAll(async () => {
  app = await crearAppDePrueba(); // conecta con Redis; la base de este fichero la vacía soporte/entorno.ts
});

describe('caché del listado', () => {
  it('se sirve de la caché y crear, cambiar o borrar un evento la invalida', async () => {
    const { agente: admin } = await entrarComo(app, 'admin');
    const ruta = '/eventos?ciudad=C%C3%A1diz&limit=50';
    const primera = await request(app).get(ruta);
    const segunda = await request(app).get(ruta);
    expect([primera.headers['x-cache'], segunda.headers['x-cache']]).toEqual(['MISS', 'HIT']);
    expect(segunda.body).toEqual(primera.body);

    const creado = await admin.post('/eventos').send(evento({ nombre: 'Nuevo en Cádiz', ciudad: 'Cádiz' })).expect(201);
    const tercera = await request(app).get(ruta);
    expect(tercera.headers['x-cache']).toBe('MISS');
    expect(tercera.body.items.some((e: { id: number }) => e.id === creado.body.id)).toBe(true);

    // Cambiar y borrar también invalidan: cada ruta que escribe sube la versión
    const id = creado.body.id;
    const cambio = evento({ nombre: 'Cambiado en Cádiz', ciudad: 'Cádiz' });
    await admin.put(`/eventos/${id}`).set('If-Match', creado.headers.etag).send(cambio).expect(200);
    const cuarta = await request(app).get(ruta);
    expect(cuarta.headers['x-cache']).toBe('MISS');
    expect(cuarta.body.items.some((e: { nombre: string }) => e.nombre === 'Cambiado en Cádiz')).toBe(true);

    await admin.delete(`/eventos/${id}`).expect(204);
    const quinta = await request(app).get(ruta);
    expect(quinta.headers['x-cache']).toBe('MISS');
    expect(quinta.body.items.some((e: { id: number }) => e.id === id)).toBe(false);
  });

  it('dos consultas distintas no comparten copia, y la copia caduca sola', async () => {
    const a = await request(app).get('/eventos?limit=2');
    const b = await request(app).get('/eventos?limit=3');
    expect([a.headers['x-cache'], b.headers['x-cache']]).toEqual(['MISS', 'MISS']);
    const claves = await redisCache!.keys('eventos:lista:*');
    expect(claves.length).toBeGreaterThanOrEqual(2);
    for (const k of claves) {
      const ttl = await redisCache!.ttl(k);
      expect(ttl).toBeGreaterThan(0);
      expect(ttl).toBeLessThanOrEqual(30);
    }
  });
});
