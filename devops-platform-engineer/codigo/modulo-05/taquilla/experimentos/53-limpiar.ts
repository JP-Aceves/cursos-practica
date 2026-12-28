// Cuánto cuesta cada manera de empezar un test con la base limpia. Mediana de varias repeticiones.
import { execFileSync } from 'node:child_process';
import pg from 'pg';
import { PostgreSqlContainer } from '@testcontainers/postgresql';

const mediana = (xs: number[]) => xs.toSorted((a, b) => a - b)[Math.floor(xs.length / 2)]!;
const ms = (n: number) => `${n.toFixed(0)} ms`;
async function medir(repeticiones: number, f: () => Promise<void>): Promise<number> {
  const tiempos: number[] = [];
  for (let i = 0; i < repeticiones; i++) {
    const t = performance.now();
    await f();
    tiempos.push(performance.now() - t);
  }
  return mediana(tiempos);
}
const migrar = (url: string) =>
  execFileSync(process.execPath, ['scripts/migrar.ts'], { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' });

// 1. Un contenedor por test: arrancar, migrar y parar
const porTest = await medir(5, async () => {
  const c = await new PostgreSqlContainer('postgres:18').withDatabase('tienda').start();
  migrar(c.getConnectionUri());
  await c.stop();
});
console.log(`contenedor nuevo (arrancar, migrar y parar): ${ms(porTest)}`);

// Un contenedor para el resto
const contenedor = await new PostgreSqlContainer('postgres:18').withDatabase('tienda').start();
const url = contenedor.getConnectionUri();
migrar(url);
const sembrar = async (db: pg.Client) => {
  await db.query(`INSERT INTO eventos (nombre, lugar, ciudad, fecha, aforo, precio_centimos)
    SELECT 'e' || g, 'Sala', 'Sevilla', now(), 100, 1000 FROM generate_series(1, 100) g`);
};

// 2. TRUNCATE
const db = new pg.Client({ connectionString: url });
await db.connect();
const truncate = await medir(20, async () => {
  await sembrar(db);
  await db.query('TRUNCATE usuarios, eventos, compras, sesiones, correos_enviados RESTART IDENTITY CASCADE');
});
console.log(`TRUNCATE de las cinco tablas (con 100 filas sembradas antes): ${ms(truncate)}`);

// 3. Instantánea del contenedor: hay que cerrar la conexión antes de cada operación
await db.end();
await contenedor.snapshot();
const instantanea = await medir(10, async () => {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  await sembrar(c);
  await c.end();
  await contenedor.restoreSnapshot();
});
console.log(`restoreSnapshot (con 100 filas sembradas antes): ${ms(instantanea)}`);

// 4. Una base nueva copiada de una plantilla
const admin = new pg.Client({ connectionString: url.replace('/tienda', '/postgres') });
await admin.connect();
await admin.query('CREATE DATABASE plantilla TEMPLATE tienda');
let n = 0;
const plantilla = await medir(20, async () => {
  const nombre = `copia_${n++}`;
  await admin.query(`CREATE DATABASE ${nombre} TEMPLATE plantilla`);
  await admin.query(`DROP DATABASE ${nombre} WITH (FORCE)`);
});
console.log(`CREATE DATABASE ... TEMPLATE y DROP DATABASE: ${ms(plantilla)}`);
await admin.end();
await contenedor.stop();
