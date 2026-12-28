import { chromium } from 'playwright-core';

const APP = 'http://localhost:3108';
const POSTHOG = 'http://localhost:8099'; // el PostHog simulado
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
const ANA = '11111111-1111-4111-8111-111111111111';
const BRUNO = '33333333-3333-4333-8333-333333333333';
const pedir = (ruta) => fetch(`${POSTHOG}${ruta}`).then((r) => r.json());

// Un navegador normal para el SDK: con `webdriver` activo, posthog-js descarta los eventos por «bot».
const navegador = await chromium.launch({ channel: 'chrome' });
const contexto = await navegador.newContext({ userAgent: UA });
await contexto.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
const pagina = await contexto.newPage();

const EQUIPO_AURORA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

// Cada evento, con quién lo manda (navegador o servidor) y a nombre de quién.
function describir(e) {
  const servidor = e.propiedades['$lib'] === 'posthog-node';
  const nombres = { [ANA]: 'Ana', [BRUNO]: 'Bruno', [EQUIPO_AURORA]: 'equipo Aurora' };
  const quien = nombres[e.distinctId] ?? (servidor ? 'un equipo' : 'anónimo');
  return `${e.evento} (${servidor ? 'servidor' : 'navegador'}, ${quien})`;
}

async function ver(titulo) {
  await pagina.waitForTimeout(2500);
  const { eventos } = await pedir('/__estado');
  console.log(`${titulo}:`, eventos.map(describir));
  await pedir('/__limpiar');
}

async function entrar(correo) {
  await pagina.goto(`${APP}/entrar`);
  await pagina.locator('#email').fill(correo);
  await pagina.locator('#clave').fill('prueba-local-123');
  await pagina.getByRole('button', { name: /^Entrar$/ }).first().click();
  await pagina.getByTestId('usuario').waitFor();
}

await pedir('/__limpiar');
await pagina.goto(`${APP}/entrar`);
await pagina.getByRole('button', { name: 'Aceptar' }).click();
await ver('1. aceptar las cookies, sin sesión');

await entrar('ana@aurora.test');
await ver('2. Ana entra');

await pagina.getByRole('link', { name: 'Nueva', exact: true }).click();
await ver('2b. Ana navega con la sesión puesta');

await pagina.locator('#titulo').fill(`Prueba de analítica ${Date.now()}`);
await pagina.getByRole('button', { name: 'Enviar sugerencia' }).click();
await pagina.waitForURL(/\/sugerencias\//);
await ver('2c. Ana crea una sugerencia');

await pagina.getByRole('button', { name: 'Salir' }).click();
await pagina.getByRole('link', { name: 'Entrar' }).first().waitFor();
await ver('3. Ana sale');
console.log('   elección de cookies tras salir:', await pagina.evaluate(() => localStorage.getItem('__ph_opt_in_out_phc_prueba')));

await entrar('bruno@brisa.test');
await ver('4. Bruno entra en el mismo navegador');
await pagina.getByRole('button', { name: 'Salir' }).click();
await pagina.goto(`${APP}/registro`);
await pagina.locator('#nombre').fill('Diana');
await pagina.locator('#email').fill('diana@demo.test');
await pagina.locator('#clave').fill('una-clave-larga-de-prueba');
await pagina.getByRole('button', { name: 'Crear la cuenta' }).click();
await pagina.waitForURL(`${APP}/equipo/nuevo`);
await pedir('/__limpiar');
await pagina.locator('#nombre-equipo').fill('Equipo de Diana');
await pagina.getByRole('button', { name: 'Crear el equipo' }).click();
await pagina.waitForURL(`${APP}/`);
await ver('5. Diana se registra y crea su equipo');
await navegador.close();
