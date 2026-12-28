// Comprueba si cada página se restaura de la bfcache al volver atrás. Chrome se lanza sin los argumentos de automatización
// que desactivan la bfcache y se controla por el protocolo de DevTools.
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const base = process.argv[2];
const proceso = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9333', '--user-data-dir=/tmp/fe-m09-chrome', 'about:blank'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const navegador = await chromium.connectOverCDP('http://127.0.0.1:9333');
const contexto = navegador.contexts()[0];
for (const nombre of ['bf-ok', 'bf-unload', 'bf-nostore', 'bf-canal']) {
  const pagina = await contexto.newPage();
  await pagina.goto(`${base}/${nombre}.html`, { waitUntil: 'load' });
  await pagina.evaluate(() => { window.__marca = 'viva'; });
  await pagina.goto(`${base}/otra.html`, { waitUntil: 'load' });
  await pagina.waitForTimeout(500);
  await pagina.goBack({ waitUntil: 'commit' });
  await pagina.waitForTimeout(500);
  const r = await pagina.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const razones = nav.notRestoredReasons ? JSON.parse(JSON.stringify(nav.notRestoredReasons)).reasons?.map((x) => x.reason) : null;
    return { restaurada: window.__marca === 'viva', estado: document.querySelector('#estado').textContent, razones };
  });
  console.log(nombre.padEnd(11), JSON.stringify(r));
  await pagina.close();
}
// Una página abierta con window.open conserva una referencia a la que la abrió: relacionadas, no se guardan.
const origen = await contexto.newPage();
await origen.goto(`${base}/otra.html`, { waitUntil: 'load' });
const [hija] = await Promise.all([contexto.waitForEvent('page'), origen.evaluate(() => { window.open('/bf-ok.html'); })]);
await hija.waitForLoadState('load');
await hija.evaluate(() => { window.__marca = 'viva'; });
await hija.goto(`${base}/otra.html`, { waitUntil: 'load' });
await hija.waitForTimeout(500);
await hija.goBack({ waitUntil: 'commit' });
await hija.waitForTimeout(500);
console.log('con opener'.padEnd(11), JSON.stringify(await hija.evaluate(() => {
  const nav = performance.getEntriesByType('navigation')[0];
  const razones = nav.notRestoredReasons ? JSON.parse(JSON.stringify(nav.notRestoredReasons)).reasons?.map((x) => x.reason) : null;
  return { restaurada: window.__marca === 'viva', estado: document.querySelector('#estado').textContent, razones };
})));
await navegador.close();
proceso.kill();
