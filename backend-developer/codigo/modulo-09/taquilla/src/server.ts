import { crearApp } from './app.ts';
import { cerrarCola } from './colas.ts';
import { pool } from './db.ts';
import { cerrarRedis, conectarRedis } from './redis.ts';

const puerto = Number(process.env.PORT ?? 3000);
// No se espera a Redis: la API arranca igual y la caché se salta sola mientras no haya conexión
void conectarRedis().catch((err) => console.error(JSON.stringify({ msg: 'redis_no_conecta', err: String(err) })));

const servidor = crearApp().listen(puerto, () => {
  console.log(JSON.stringify({ msg: 'Taquilla escuchando', puerto }));
});

// Orden de cierre: primero dejar de aceptar peticiones, después la cola, Redis y la base.
process.once('SIGTERM', () => {
  console.log(JSON.stringify({ msg: 'SIGTERM: dejo de aceptar peticiones' }));
  servidor.close(async () => {
    await cerrarCola();
    await cerrarRedis();
    await pool.end();
    console.log(JSON.stringify({ msg: 'pool cerrado' }));
  });
  servidor.closeIdleConnections();
});
