// Pinta una lista y, con ella a medias, hace un segundo clic: mide cuánto espera ese clic (CPU ×4).
import { chromium } from 'playwright-core';

const [url] = process.argv.slice(2);
const navegador = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const salidas = [];
for (let i = 0; i < 5; i++) {
  const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  const pagina = await contexto.newPage();
  const consola = [];
  pagina.on('console', (m) => consola.push(m.text()));
  const cdp = await contexto.newCDPSession(pagina);
  await pagina.goto(url, { waitUntil: 'load' });
  await pagina.evaluate(() => {
    window.__e = [];
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (e.name === 'click') window.__e.push({ retardo: e.processingStart - e.startTime, proceso: e.processingEnd - e.processingStart, total: e.duration });
    }).observe({ type: 'event', durationThreshold: 16, buffered: true });
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const a = await pagina.locator('#pintar').boundingBox();
  const b = await pagina.locator('#contar').boundingBox();
  // Sin esperar la respuesta del primero: el segundo clic llega mientras la página sigue ocupada.
  const clic = (x, y) => Promise.all(['mousePressed', 'mouseReleased'].map((type) =>
    cdp.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })));
  const primero = clic(a.x + 5, a.y + 5);
  await new Promise((r) => setTimeout(r, 40));
  await Promise.all([primero, clic(b.x + 5, b.y + 5)]);
  await pagina.waitForTimeout(3000);
  const e = await pagina.evaluate(() => window.__e);
  salidas.push({ eventos: e, consola });
  await contexto.close();
}
await navegador.close();
const ultimo = (s) => s.eventos.at(-1) ?? { retardo: 0, proceso: 0, total: 0 };
const mediana = (v) => [...v].sort((x, y) => x - y)[Math.floor(v.length / 2)];
console.log(JSON.stringify({
  url,
  segundo_clic_espera_ms: Math.round(mediana(salidas.map((s) => ultimo(s).retardo))),
  segundo_clic_procesamiento_ms: Math.round(mediana(salidas.map((s) => ultimo(s).proceso))),
  segundo_clic_presentacion_ms: Math.round(mediana(salidas.map((s) => ultimo(s).total - ultimo(s).retardo - ultimo(s).proceso))),
  segundo_clic_total_ms: Math.round(mediana(salidas.map((s) => ultimo(s).total))),
  clics_con_entrada_lenta: salidas.map((s) => s.eventos.length),
  loaf: salidas[0].consola,
}));
