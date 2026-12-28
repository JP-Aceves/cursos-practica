import { chromium } from 'playwright-core';

const APP = 'http://localhost:3108';
const POSTHOG = 'http://localhost:8099'; // el PostHog simulado
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
const pedir = (ruta) => fetch(`${POSTHOG}${ruta}`).then((r) => r.json());

const navegador = await chromium.launch({ channel: 'chrome' });
const contexto = await navegador.newContext({ userAgent: UA });
await contexto.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
const pagina = await contexto.newPage();

await pagina.goto(`${APP}/entrar`);
await pagina.getByRole('button', { name: 'Aceptar' }).click();
await pagina.locator('#email').fill('ana@aurora.test');
await pagina.locator('#clave').fill('prueba-local-123');
await pagina.getByRole('button', { name: /^Entrar$/ }).first().click();
await pagina.getByTestId('usuario').waitFor();
await pagina.goto(`${APP}/precios`);
await pedir('/__limpiar');

// El clic lanza la Server Action, que se va a Stripe y cambia de página: ¿llega el evento?
// Aquí no hay Stripe, así que el cambio de página lo hace la prueba, justo después del clic.
await pagina.getByRole('button', { name: 'Contratar Pro' }).click();
await pagina.goto(`${APP}/cookies`);
await pagina.waitForTimeout(5000);
const { eventos } = await pedir('/__estado');
console.log(
  eventos.map((e) => ({ evento: e.evento, plan: e.propiedades.plan ?? null })).filter((e) => e.evento === 'checkout_started'),
);
await navegador.close();
