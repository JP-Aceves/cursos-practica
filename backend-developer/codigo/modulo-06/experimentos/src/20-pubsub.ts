import { redis } from './redis.ts';
import { pausa } from './pausa.ts';

// Una conexión que se suscribe no puede hacer otra cosa: se usa una copia
const oyente = redis.duplicate();
oyente.on('error', (err) => console.error({ msg: 'oyente_error', err: String(err) }));
await oyente.connect();
console.log('publish sin oyente ->', await redis.publish('avisos', 'sin oyente')); // 0
await oyente.subscribe('avisos', (mensaje) => console.log('recibido:', mensaje));
console.log('publish con oyente ->', await redis.publish('avisos', 'dos')); // 1
await pausa(50);
await oyente.close(); // el oyente se cae
console.log('publish tras caer  ->', await redis.publish('avisos', 'tres')); // 0
await redis.close();
