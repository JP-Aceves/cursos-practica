import { crearApp } from './app.ts';
import { pool } from './db.ts';

const puerto = Number(process.env.PORT ?? 3000);
const servidor = crearApp().listen(puerto, () => {
  console.log(JSON.stringify({ msg: 'Taquilla escuchando', puerto }));
});

// Orden de cierre: primero dejar de aceptar peticiones, después cerrar la base.
process.once('SIGTERM', () => {
  console.log(JSON.stringify({ msg: 'SIGTERM: dejo de aceptar peticiones' }));
  servidor.close(async () => {
    await pool.end();
    console.log(JSON.stringify({ msg: 'pool cerrado' }));
  });
  servidor.closeIdleConnections();
});
