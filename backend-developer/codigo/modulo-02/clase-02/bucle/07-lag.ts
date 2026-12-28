import { monitorEventLoopDelay } from 'node:perf_hooks';

const histograma = monitorEventLoopDelay({ resolution: 10 });
histograma.enable();

function bloquear(ms: number) {
  const fin = performance.now() + ms;
  while (performance.now() < fin) { /* ocupado */ }
}

setTimeout(() => bloquear(500), 50);
setTimeout(() => {
  histograma.disable();
  const ms = (nanosegundos: number) => Math.round(nanosegundos / 1e6);
  console.log(`max ${ms(histograma.max)} ms, p99 ${ms(histograma.percentile(99))} ms, media ${ms(histograma.mean)} ms`);
}, 3000);
