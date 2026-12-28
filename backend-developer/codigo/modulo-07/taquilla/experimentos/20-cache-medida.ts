// Mide el listado de eventos sin caché, con la caché vacía (MISS) y con la copia hecha (HIT).
// Uso: node experimentos/20-cache-medida.ts <url sin Redis> <url con Redis>
const [sinRedis, conRedis] = process.argv.slice(2);
if (!sinRedis || !conRedis) throw new Error('Faltan las dos direcciones de la API');

const mediana = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

async function tiempos(base: string, limites: number[]) {
  const ms: number[] = [];
  const origenes = new Set<string>();
  for (const limit of limites) {
    const t0 = performance.now();
    const res = await fetch(`${base}/eventos?limit=${limit}`);
    await res.text();
    ms.push(performance.now() - t0);
    origenes.add(res.headers.get('x-cache') ?? '-');
  }
  return { mediana: Number(mediana(ms).toFixed(1)), origenes: [...origenes] };
}

// 30 consultas distintas (limit de 1 a 30): cada una es una clave distinta
const limites = Array.from({ length: 30 }, (_, i) => i + 1);
for (let ronda = 1; ronda <= 3; ronda++) {
  const base = await tiempos(sinRedis, limites);
  const miss = await tiempos(conRedis, limites);
  const hit = await tiempos(conRedis, limites);
  console.log({ ronda, sinRedisMs: base.mediana, missMs: miss.mediana, hitMs: hit.mediana, origenes: [...miss.origenes, ...hit.origenes] });
  await fetch(`${conRedis}/eventos?limit=1`); // la siguiente ronda empieza con la copia vigente: se espera a que caduque
  await new Promise((ok) => setTimeout(ok, 31_000));
}
