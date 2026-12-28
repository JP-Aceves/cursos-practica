// Pasa el ratón por un enlace con reglas de especulación, hace clic y mira cómo llegó la página siguiente.
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const base = process.argv[2];
const proceso = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9334', '--user-data-dir=/tmp/fe-m09-chrome2', 'about:blank'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const navegador = await chromium.connectOverCDP('http://127.0.0.1:9334');
const contexto = navegador.contexts()[0];
for (const [enlace, hover] of [['#uno', true], ['#dos', true], ['#uno', false], ['#salir', true]]) {
  const pagina = await contexto.newPage();
  await pagina.goto(`${base}/especular.html`, { waitUntil: 'load' });
  if (hover) {
    await pagina.hover(enlace);
    await pagina.waitForTimeout(1500);
  }
  await Promise.all([pagina.waitForURL(/cursos/), pagina.click(enlace)]);
  await pagina.waitForTimeout(500);
  const r = await pagina.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    return { activationStart: Math.round(nav.activationStart), entrega: nav.deliveryType, responseStart: Math.round(nav.responseStart) };
  });
  console.log(`${enlace} ${hover ? 'con' : 'sin'} ratón`.padEnd(18), JSON.stringify(r));
  await pagina.close();
}
await navegador.close();
proceso.kill();
