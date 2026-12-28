import { Pool } from 'pg';
import { secreto } from './config.ts';

export const pool = new Pool({
  connectionString: secreto('DATABASE_URL'), // la cadena vive fuera del código
  max: Number(process.env.POOL_MAX ?? 10),
  connectionTimeoutMillis: 5_000,
});

// Sin este oyente, un cliente inactivo que pierde la conexión tumba el proceso.
pool.on('error', (err) => {
  console.error(JSON.stringify({ msg: 'cliente inactivo caído', err: err.message }));
});
