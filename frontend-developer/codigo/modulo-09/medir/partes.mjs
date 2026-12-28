// Los cuatro tramos del LCP de una imagen: TTFB, retraso de carga, duración de carga y retraso de pintado.
import { chromium } from 'playwright-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const [url, repeticiones = '5'] = process.argv.slice(2);
const mediana = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const navegador = await chromium.launch({ executablePath: CHROME, headless: true });
const tramos = [];
for (let i = 0; i < Number(repeticiones); i++) {
  const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  const pagina = await contexto.newPage();
  const cdp = await contexto.newCDPSession(pagina);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8,
  });
  await pagina.goto(url, { waitUntil: 'load' });
  await pagina.waitForTimeout(2500);
  tramos.push(await pagina.evaluate(async () => {
    const lcp = await new Promise((r) => new PerformanceObserver((l) => r(l.getEntries().at(-1))).observe({ type: 'largest-contentful-paint', buffered: true }));
    const nav = performance.getEntriesByType('navigation')[0];
    const recurso = performance.getEntriesByType('resource').find((e) => e.name === lcp.url);
    return {
      ttfb: nav.responseStart,
      retrasoCarga: recurso.requestStart - nav.responseStart,
      duracionCarga: recurso.responseEnd - recurso.requestStart,
      retrasoPintado: lcp.startTime - recurso.responseEnd,
      lcp: lcp.startTime,
    };
  }));
  await contexto.close();
}
await navegador.close();
const r = (n) => Math.round(n);
const clave = (k) => r(mediana(tramos.map((t) => t[k])));
console.log(JSON.stringify({ url, ttfb: clave('ttfb'), retrasoCarga: clave('retrasoCarga'), duracionCarga: clave('duracionCarga'), retrasoPintado: clave('retrasoPintado'), lcp: clave('lcp') }));
