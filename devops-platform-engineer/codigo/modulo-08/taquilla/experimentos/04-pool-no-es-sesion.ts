// pool.query presta una conexión distinta cuando hay varias consultas a la vez: BEGIN y COMMIT no se encuentran.
import { pool } from '../src/db.ts';

const pid = async () => (await pool.query('SELECT pg_backend_pid() AS pid')).rows[0].pid as number;

const enFila = new Set<number>();
for (let i = 0; i < 20; i++) enFila.add(await pid());
console.log('20 consultas una detrás de otra, conexiones usadas:', enFila.size);

const aLaVez = new Set(await Promise.all(Array.from({ length: 20 }, pid)));
console.log('20 consultas a la vez, conexiones usadas:        ', aLaVez.size);

const cliente = await pool.connect();
const pids = new Set<number>();
for (let i = 0; i < 20; i++) pids.add((await cliente.query('SELECT pg_backend_pid() AS pid')).rows[0].pid);
console.log('20 consultas con un mismo cliente, conexiones:   ', pids.size);
cliente.release();
await pool.end();
