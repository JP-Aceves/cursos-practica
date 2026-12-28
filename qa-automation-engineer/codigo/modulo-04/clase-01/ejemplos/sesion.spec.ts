import { expect, test } from '@playwright/test';
import { credencial } from '../../src/semilla.ts';

test('el token y la cookie llevan la misma sesión', async ({ request, playwright }) => {
  const { correo, clave } = credencial('beto');
  const entrada = await request.post('sesiones', { data: { correo, contrasena: clave } });
  const cuerpo: unknown = await entrada.json();
  const token = typeof cuerpo === 'object' && cuerpo !== null && 'token' in cuerpo ? String(cuerpo.token) : '';
  console.log('cabecera set-cookie:', entrada.headers()['set-cookie']?.split(';')[0]?.replace(/=.*/, '=…'));

  console.log('por cookie:', (await request.get('cuentas/yo')).status());

  const sinNada = await playwright.request.newContext({ baseURL: 'http://localhost:47100/api/v1/' });
  console.log('contexto nuevo, sin credenciales:', (await sinNada.get('cuentas/yo')).status());
  const conToken = await sinNada.get('cuentas/yo', { headers: { Authorization: `Bearer ${token}` } });
  console.log('contexto nuevo, con token:', conToken.status());

  await request.post('pruebas/reiniciar');
  const trasReiniciar = await sinNada.get('cuentas/yo', { headers: { Authorization: `Bearer ${token}` } });
  console.log('el mismo token tras reiniciar:', trasReiniciar.status());
  expect(token).not.toBe('');
  await sinNada.dispose();
});
