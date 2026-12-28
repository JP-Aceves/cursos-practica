import { monitorEventLoopDelay } from 'node:perf_hooks';

function sumaPesada(desde: number, hasta: number): number {
  let s = 0;
  for (let i = desde; i < hasta; i++) s += Math.sqrt(i);
  return s;
}

const TOTAL = 400_000_000;
const TROZO = 20_000_000;
const modo = process.argv[2] ?? 'seguido';

async function trabajar(): Promise<number> {
  if (modo === 'seguido') return sumaPesada(0, TOTAL);
  let s = 0;
  for (let desde = 0; desde < TOTAL; desde += TROZO) {
    s += sumaPesada(desde, desde + TROZO);
    await new Promise<void>((resolve) => setImmediate(resolve)); // cede el turno al bucle
  }
  return s;
}

const histograma = monitorEventLoopDelay({ resolution: 10 });
histograma.enable();
setTimeout(async () => {
  const t = performance.now();
  await trabajar();
  const ms = Math.round(performance.now() - t);
  await new Promise<void>((resolve) => setTimeout(resolve, 30)); // deja que el histograma anote el último retraso
  histograma.disable();
  console.log(`${modo}: ${ms} ms en total, retraso máximo del bucle ${Math.round(histograma.max / 1e6)} ms`);
}, 50);
