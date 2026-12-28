// Simula visitas a la librería y enseña la página /vitals con el p75 que ha recogido el Route Handler.
import { chromium } from 'playwright-core';

const base = process.argv[2];
const navegador = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
for (let i = 0; i < 6; i++) {
  const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const pagina = await contexto.newPage();
  const cdp = await contexto.newCDPSession(pagina);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await pagina.goto(base + '/', { waitUntil: 'load' });
  await pagina.waitForTimeout(2500);
  await pagina.locator('h1').tap();
  await pagina.waitForTimeout(500);
  if (i % 3 === 2) { await pagina.reload({ waitUntil: 'load' }); await pagina.waitForTimeout(2500); }
  await pagina.goto(base + '/esqueleto-bajo', { waitUntil: 'load' });
  await pagina.waitForTimeout(2500);
  await contexto.close();
}
const contexto = await navegador.newContext();
const pagina = await contexto.newPage();
await pagina.goto(base + '/vitals', { waitUntil: 'networkidle' });
console.log(await pagina.locator('table').innerText());
await navegador.close();
