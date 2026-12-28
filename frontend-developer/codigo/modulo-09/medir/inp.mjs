// Escribe una letra en una caja de búsqueda y mide lo que tarda la página en pintar la respuesta (Event Timing).
import { chromium } from 'playwright-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const [url, selector, tecla = 'm', repeticiones = '5', cpu = '4'] = process.argv.slice(2);
const mediana = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const navegador = await chromium.launch({ executablePath: CHROME, headless: true });
const filas = [];
for (let i = 0; i < Number(repeticiones); i++) {
  const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  const pagina = await contexto.newPage();
  const cdp = await contexto.newCDPSession(pagina);
  await pagina.goto(url, { waitUntil: 'load' });
  await pagina.waitForTimeout(1500);
  await pagina.evaluate(() => {
    window.__eventos = [];
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__eventos.push({ nombre: e.name, duracion: e.duration, retardo: e.processingStart - e.startTime, proceso: e.processingEnd - e.processingStart });
    }).observe({ type: 'event', durationThreshold: 16, buffered: true });
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(cpu) });
  await pagina.focus(selector);
  await pagina.keyboard.press(tecla);
  await pagina.waitForTimeout(2500);
  const eventos = await pagina.evaluate(() => window.__eventos);
  const peor = eventos.reduce((a, e) => (e.duracion > a.duracion ? e : a), { duracion: 0, retardo: 0, proceso: 0, nombre: '-' });
  filas.push(peor);
  await contexto.close();
}
await navegador.close();
const clave = (k) => Math.round(mediana(filas.map((f) => f[k])));
console.log(JSON.stringify({ url, interaccion_ms: clave('duracion'), retardo_entrada_ms: clave('retardo'), procesamiento_ms: clave('proceso'), por_pasada: filas.map((f) => Math.round(f.duracion)) }));
