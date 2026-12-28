import { Suspense } from 'react';
import { connection } from 'next/server';
import { resumen } from '@/lib/vitals';

async function Tabla() {
  await connection();
  const filas = resumen();
  return (
    <table>
      <thead>
        <tr><th>Métrica</th><th>Navegación</th><th>Visitas</th><th>p75</th></tr>
      </thead>
      <tbody>
        {filas.map((f) => (
          <tr key={`${f.nombre}-${f.tipo}`}>
            <td>{f.nombre}</td><td>{f.tipo}</td><td>{f.visitas}</td><td>{f.p75.toFixed(3)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function Vitals() {
  return (
    <main>
      <h1>Core Web Vitals</h1>
      <Suspense fallback={<p>Cargando métricas…</p>}>
        <Tabla />
      </Suspense>
    </main>
  );
}
