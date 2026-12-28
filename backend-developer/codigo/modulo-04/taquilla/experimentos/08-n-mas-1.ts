// Los diez primeros eventos con cuántas compras tiene cada uno: 11 consultas frente a 1.
import { pool } from '../src/db.ts';

let consultas = 0;
const contar = <T>(promesa: Promise<T>) => (consultas++, promesa);

async function malo() {
  consultas = 0;
  const { rows: eventos } = await contar(
    pool.query('SELECT id, nombre FROM eventos ORDER BY id LIMIT 10'),
  );
  for (const e of eventos) {
    const r = await contar(
      pool.query('SELECT count(*) FROM compras WHERE evento_id = $1', [e.id]),
    );
    e.compras = Number(r.rows[0].count);
  }
  return eventos;
}

async function bueno() {
  consultas = 0;
  const { rows } = await contar(
    pool.query(`
      SELECT e.id, e.nombre, count(c.id)::int AS compras
      FROM eventos e
      LEFT JOIN compras c ON c.evento_id = e.id
      GROUP BY e.id
      ORDER BY e.id
      LIMIT 10`),
  );
  return rows;
}

const mediana = (xs: number[]) => xs.toSorted((a, b) => a - b)[Math.floor(xs.length / 2)]!;

// Con un argumento («malo» o «bueno») ejecuta esa versión una sola vez, para contar sus sentencias en el log.
const una = process.argv[2];
if (una) {
  await (una === 'malo' ? malo() : bueno());
  console.log(`${una}: ${consultas} consultas desde Node`);
  await pool.end();
  process.exit(0);
}

for (const [nombre, fn] of [['N+1', malo], ['JOIN', bueno]] as const) {
  await fn(); // calentamiento
  const tiempos: number[] = [];
  let cuantas = 0;
  for (let i = 0; i < 21; i++) {
    const inicio = performance.now();
    await fn();
    tiempos.push(performance.now() - inicio);
    cuantas = consultas;
  }
  console.log(`${nombre.padEnd(4)} ${String(cuantas).padStart(2)} consultas, mediana ${mediana(tiempos).toFixed(1)} ms`);
}
await pool.end();
