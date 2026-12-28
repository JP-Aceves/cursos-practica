import { monitorEventLoopDelay } from 'node:perf_hooks';

export function vigilarBucle(umbralMs = 100, cadaMs = 5000): () => void {
  const histograma = monitorEventLoopDelay({ resolution: 10 });
  histograma.enable();
  const reloj = setInterval(() => {
    const peor = histograma.max / 1e6; // de nanosegundos a milisegundos
    if (peor > umbralMs) console.warn(`lag del bucle: ${peor.toFixed(0)} ms en los últimos ${cadaMs / 1000} s`);
    histograma.reset();
  }, cadaMs).unref();
  return () => {
    clearInterval(reloj);
    histograma.disable();
  };
}
