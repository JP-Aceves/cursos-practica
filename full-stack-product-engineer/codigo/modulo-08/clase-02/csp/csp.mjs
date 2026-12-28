import { chromium } from 'playwright-core';

const APP = 'http://localhost:3108';
const POSTHOG = 'http://localhost:8099'; // el PostHog simulado
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
const pedir = (ruta) => fetch(`${POSTHOG}${ruta}`).then((r) => r.json());

const navegador = await chromium.launch({ channel: 'chrome' });
const contexto = await navegador.newContext({ userAgent: UA });
await contexto.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
const pagina = await contexto.newPage();

// Lo que el navegador dice en la consola sobre la política de contenido.
const avisos = [];
pagina.on('console', (m) => {
  if (m.text().includes('Content Security Policy')) avisos.push(m.text().slice(0, 140));
});

await pedir('/__limpiar');
await pagina.goto(`${APP}/entrar`);
await pagina.getByRole('button', { name: 'Aceptar' }).click();
await pagina.waitForTimeout(4000);

const { eventos } = await pedir('/__estado');
console.log('eventos que llegaron:', eventos.map((e) => e.evento));
console.log('avisos de la política de contenido:', avisos.length);
for (const aviso of [...new Set(avisos)].slice(0, 2)) console.log(' ', aviso);
await navegador.close();
