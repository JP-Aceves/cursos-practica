import { chromium } from 'playwright-core';

const APP = 'http://localhost:3108';
const POSTHOG = 'http://localhost:8099'; // el PostHog simulado: apunta lo que llega
const pedir = (ruta) => fetch(`${POSTHOG}${ruta}`).then((r) => r.json());

// Lo que ha salido hacia /rlx (el proxy) desde la última limpieza.
async function salido() {
  const { eventos, peticiones } = await pedir('/__estado');
  return {
    peticiones: peticiones.map((p) => `${p.metodo} ${p.ruta.split('?')[0]}`),
    eventos: eventos.map((e) => `${e.evento} (${e.propiedades['$cookieless_mode'] ? 'sin cookies, id ' + e.distinctId : 'con cookies'})`),
  };
}

async function almacen(contexto, pagina) {
  const cookies = (await contexto.cookies()).map((c) => c.name).filter((n) => n.startsWith('ph'));
  const local = await pagina.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('ph')));
  return { cookies, localStorage: local };
}

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';

async function recorrido(titulo, boton) {
  const navegador = await chromium.launch({ channel: 'chrome' });
  // Un navegador normal para el SDK: con `webdriver` activo, posthog-js descarta los eventos por «bot».
  const contexto = await navegador.newContext({ userAgent: UA });
  await contexto.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  const pagina = await contexto.newPage();
  await pedir('/__limpiar');
  await pagina.goto(`${APP}/entrar`);
  await pagina.getByRole('dialog', { name: 'Cookies' }).waitFor();
  await pagina.waitForTimeout(3000);
  console.log(`\n== ${titulo}\nantes de decidir:`, await salido(), await almacen(contexto, pagina));
  if (boton) {
    await pedir('/__limpiar');
    await pagina.getByRole('button', { name: boton }).click();
    await pagina.waitForTimeout(4000);
    console.log(`después de «${boton}»:`, await salido(), await almacen(contexto, pagina));
  }
  await navegador.close();
}

await recorrido('Sin decidir');
await recorrido('Aceptar', 'Aceptar');
await recorrido('Rechazar', 'Rechazar');
