import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { crearManejador } from '../src/app.ts';

describe('API', () => {
  let server: Server;
  let base: string;
  let dir: string;

  before(async () => {
    dir = await mkdtemp(join(tmpdir(), 'notas-api-'));
    const ruta = join(dir, 'notas.json');
    await writeFile(ruta, JSON.stringify([{ id: 'n1', texto: 'Comprar pan y leche para toda la semana', creada: '2026-11-22T10:00:00.000Z' }]));
    server = createServer(crearManejador(ruta));
    await new Promise<void>((resolve) => server.listen(0, resolve));
    base = `http://localhost:${(server.address() as AddressInfo).port}`;
  });

  after(async () => {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await rm(dir, { recursive: true });
  });

  test('GET /notas devuelve resúmenes', async () => {
    const res = await fetch(`${base}/notas`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), [{ id: 'n1', resumen: 'Comprar pan y leche…' }]);
  });

  test('GET /notas/:id devuelve la nota o 404', async () => {
    assert.equal((await fetch(`${base}/notas/n1`)).status, 200);
    assert.equal((await fetch(`${base}/notas/zzz`)).status, 404);
  });

  test('POST /notas crea con 201 y rechaza lo inválido con 400', async () => {
    const enviar = (cuerpo: string) => fetch(`${base}/notas`, { method: 'POST', body: cuerpo, headers: { 'content-type': 'application/json' } });
    const creada = await enviar('{"texto":"Llamar a Ana"}');
    assert.equal(creada.status, 201);
    const nota = (await creada.json()) as { id: string; texto: string };
    assert.equal(nota.texto, 'Llamar a Ana');
    assert.equal((await fetch(`${base}/notas/${nota.id}`)).status, 200);
    assert.equal((await enviar('{"texto":""}')).status, 400);
    assert.equal((await enviar('esto no es JSON')).status, 400);
  });

  test('POST /notas con más de 1 MB responde 413', async () => {
    const res = await fetch(`${base}/notas`, { method: 'POST', body: JSON.stringify({ texto: 'x'.repeat(1_200_000) }) });
    assert.equal(res.status, 413);
  });

  test('GET /export entrega un gzip que contiene las notas', async () => {
    const res = await fetch(`${base}/export`);
    assert.equal(res.headers.get('content-type'), 'application/gzip');
    const notas = JSON.parse(gunzipSync(Buffer.from(await res.arrayBuffer())).toString());
    assert.ok(Array.isArray(notas) && notas.length >= 1);
  });
});
