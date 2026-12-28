import { createServer } from 'node:http';
import { crearManejador } from './app.ts';
import { vigilarBucle } from '#lib/lag.ts';

const puerto = Number(process.env.PORT ?? 3000);
const rutaDatos = process.env.DATA_FILE ?? 'data/notas.json';

const server = createServer(crearManejador(rutaDatos));
const pararVigilancia = vigilarBucle();

server.listen(puerto, () => console.log(`notas-api en http://localhost:${puerto}`));

process.on('SIGTERM', () => {
  console.log('SIGTERM: dejo de aceptar conexiones');
  pararVigilancia();
  server.close(() => console.log('sin conexiones abiertas, salgo'));
  server.closeIdleConnections();
});
