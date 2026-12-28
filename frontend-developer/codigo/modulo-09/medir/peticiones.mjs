// Cuenta las peticiones de una URL a los ficheros que casan con un patrón.
import { chromium } from 'playwright-core';

const [url, patron] = process.argv.slice(2);
const navegador = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const pagina = await navegador.newPage();
const vistas = [];
pagina.on('requestfinished', async (r) => {
  if (r.url().includes(patron)) vistas.push((await r.response()).headers()['content-length']);
});
await pagina.goto(url, { waitUntil: 'networkidle' });
console.log(`${url.split('/').pop()}: ${vistas.length} petición(es) a ${patron}`);
await navegador.close();
