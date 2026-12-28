import { redis } from './redis.ts';
import { pausa } from './pausa.ts';

type Mensaje = { id: string; message: Record<string, string> };
// xReadGroup devuelve una lista de streams (aquí uno) con sus mensajes, o null si no hay nada nuevo
const mensajesDe = (respuesta: unknown): Mensaje[] =>
  (respuesta as { messages: Mensaje[] }[] | null)?.[0]?.messages ?? [];

await redis.flushDb();
const STREAM = 'pedidos';

// El productor añade cinco pedidos; el stream los guarda
for (let n = 1; n <= 5; n++) await redis.xAdd(STREAM, '*', { pedido: String(n) });
await redis.xGroupCreate(STREAM, 'facturacion', '0', { MKSTREAM: true });

// w1 lee tres y «muere» sin confirmar ninguno
const lote = await redis.xReadGroup('facturacion', 'w1', { key: STREAM, id: '>' }, { COUNT: 3 });
console.log('w1 lee', mensajesDe(lote).map((m) => m.message.pedido));
console.log('pendientes', await redis.xPending(STREAM, 'facturacion'));

// w2 lee con '>': solo recibe lo que nadie ha recibido (los pedidos 4 y 5)
const resto = await redis.xReadGroup('facturacion', 'w2', { key: STREAM, id: '>' }, { COUNT: 10 });
console.log('w2 lee', mensajesDe(resto).map((m) => m.message.pedido));
for (const m of mensajesDe(resto)) await redis.xAck(STREAM, 'facturacion', m.id);

// Los tres de w1 siguen pendientes. Pasado un tiempo, w2 los reclama
await pausa(1100);
const reclamados = await redis.xAutoClaim(STREAM, 'facturacion', 'w2', 1000, '0-0', { COUNT: 10 });
console.log('w2 reclama', reclamados.messages.map((m) => m?.message.pedido));
for (const m of reclamados.messages) if (m) await redis.xAck(STREAM, 'facturacion', m.id);
console.log('pendientes tras confirmar', await redis.xPending(STREAM, 'facturacion'));
console.log('entradas que guarda el stream', await redis.xLen(STREAM));

await redis.flushDb();
await redis.close();
