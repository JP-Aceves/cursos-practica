// Lanza N peticiones con C a la vez y resume qué réplica contestó y cuánto tardó cada una (p50, p95, p99).
// Uso: node scripts/carga.ts http://localhost:8080/quien 300 20
const [url = 'http://localhost:8080/quien', total = '300', concurrencia = '20'] = process.argv.slice(2);
const tiempos: number[] = [];
const reparto = new Map<string, number>();
let siguiente = 0;

async function trabajador() {
  while (siguiente < Number(total)) {
    siguiente += 1;
    const t0 = performance.now();
    const r = await fetch(url);
    const cuerpo = (await r.json()) as { instancia?: string };
    tiempos.push(performance.now() - t0);
    const clave = cuerpo.instancia ?? String(r.status);
    reparto.set(clave, (reparto.get(clave) ?? 0) + 1);
  }
}
await Promise.all(Array.from({ length: Number(concurrencia) }, trabajador));

tiempos.sort((a, b) => a - b);
const p = (q: number) => tiempos[Math.min(tiempos.length - 1, Math.ceil(q * tiempos.length) - 1)]!.toFixed(0);
console.log('reparto', Object.fromEntries([...reparto].sort()));
console.log(`latencia ms: p50=${p(0.5)} p95=${p(0.95)} p99=${p(0.99)}`);
