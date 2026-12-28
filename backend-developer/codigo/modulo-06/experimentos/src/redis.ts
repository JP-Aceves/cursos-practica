import { createClient } from 'redis';
export const redis = createClient({
  url: process.env.REDIS_URL ?? 'redis://localhost:6379',
});
// Sin este oyente, un fallo de conexión tumba el proceso
redis.on('error', (err) => {
  console.error({ msg: 'redis_error', err: String(err) });
});
await redis.connect();
