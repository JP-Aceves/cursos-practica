// Carga una URL en Chrome (móvil, CPU y red ralentizadas) varias veces y da la mediana de LCP, FCP, CLS y TBT aproximado.
import { chromium } from 'playwright-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const [url, repeticiones = '5', cpu = '4'] = process.argv.slice(2);

const observar = () => {
  window.__m = { lcp: 0, lcpElemento: '', cls: 0, fcp: 0, tareas: [] };
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      window.__m.lcp = e.startTime;
      window.__m.lcpElemento = e.element ? e.element.tagName.toLowerCase() + (e.url ? ' ' + e.url.split('/').pop() : '') : '';
    }
  }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value;
  }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__m.fcp = e.startTime;
  }).observe({ type: 'paint', buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) window.__m.tareas.push(e.duration);
  }).observe({ type: 'longtask', buffered: true });
};

const mediana = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const navegador = await chromium.launch({ executablePath: CHROME, headless: true });
const filas = [];
for (let i = 0; i < Number(repeticiones); i++) {
  const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  const pagina = await contexto.newPage();
  const cdp = await contexto.newCDPSession(pagina);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(cpu) });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8,
  });
  await pagina.addInitScript(observar);
  await pagina.goto(url, { waitUntil: 'load' });
  await pagina.waitForTimeout(3500);
  const m = await pagina.evaluate(() => ({ ...window.__m, jsKb: performance.getEntriesByType('resource').filter((e) => e.initiatorType === 'script' || e.name.endsWith('.js')).reduce((s, e) => s + e.decodedBodySize, 0) / 1024 }));
  const tbt = m.tareas.reduce((s, d) => s + Math.max(0, d - 50), 0);
  filas.push({ jsKb: m.jsKb, lcp: m.lcp, fcp: m.fcp, cls: m.cls, tbt, el: m.lcpElemento });
  await contexto.close();
}
await navegador.close();
const r = (n) => Math.round(n);
console.log(JSON.stringify({
  url,
  lcp_ms: r(mediana(filas.map((f) => f.lcp))),
  fcp_ms: r(mediana(filas.map((f) => f.fcp))),
  cls: Number(mediana(filas.map((f) => f.cls)).toFixed(3)),
  tbt_ms: r(mediana(filas.map((f) => f.tbt))),
  js_kb: r(mediana(filas.map((f) => f.jsKb))),
  elemento_lcp: filas[0].el,
  lcp_por_pasada: filas.map((f) => r(f.lcp)),
}));
