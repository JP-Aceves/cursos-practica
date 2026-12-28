import { redis } from './redis.ts';

await redis.flushDb();

// string: un valor con caducidad (EX, en segundos)
await redis.set('evento:1', JSON.stringify({ id: 1, nombre: 'Jazz' }), { EX: 300 });
console.log('string', await redis.get('evento:1'), 'TTL', await redis.ttl('evento:1'));

// hash: un objeto con campos
await redis.hSet('evento:2', { nombre: 'Rock', aforo: '40' });
console.log('hash', await redis.hGetAll('evento:2'));

// list: una lista por los dos extremos
await redis.rPush('cola:avisos', ['a', 'b', 'c']);
console.log('list', await redis.lPop('cola:avisos'), await redis.lRange('cola:avisos', 0, -1));

// set: sin orden y sin repetidos
await redis.sAdd('asistentes:1', ['ana', 'luis', 'ana']);
console.log('set', await redis.sCard('asistentes:1'), await redis.sIsMember('asistentes:1', 'ana'));

// sorted set: cada miembro con su puntuación, siempre ordenado por ella
await redis.zAdd('ranking', [
  { score: 30, value: 'ana' },
  { score: 10, value: 'luis' },
  { score: 20, value: 'eva' },
]);
console.log('zset', await redis.zRangeWithScores('ranking', 0, -1));

await redis.close();
