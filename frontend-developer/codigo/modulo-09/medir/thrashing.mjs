// Compara alternar lecturas y escrituras con separarlas (CPU ×4), mediana de cinco pasadas.
import { chromium } from 'playwright-core';

const navegador = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const mediana = (v) => [...v].sort((x, y) => x - y)[Math.floor(v.length / 2)];
const tiempos = { alternando: [], separando: [] };
for (const modo of ['alternando', 'separando']) {
  for (let i = 0; i < 5; i++) {
    const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 } });
    const pagina = await contexto.newPage();
    const cdp = await contexto.newCDPSession(pagina);
    await pagina.goto(process.argv[2], { waitUntil: 'load' });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    tiempos[modo].push(await pagina.evaluate((m) => { const t = performance.now(); window[m](); return performance.now() - t; }, modo));
    await contexto.close();
  }
}
await navegador.close();
for (const [modo, v] of Object.entries(tiempos)) console.log(modo.padEnd(11), Math.round(mediana(v)), 'ms');
