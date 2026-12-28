import { createClient } from 'redis';

const cliente = createClient({
  url: 'redis://no-existe:6379',
  socket: { reconnectStrategy: (intentos) => (intentos >= 3 ? new Error('rendido') : 200) },
});
cliente.on('error', (err) => console.error({ msg: 'redis_error', err: String(err) }));
try {
  await cliente.connect();
} catch (err) {
  console.error({ msg: 'sin_conexion', err: String(err) });
}
