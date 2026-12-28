import { expect, test } from './fixtures.ts';

test('veinte lecturas del carrito con el 503 intermitente de Colmado', async ({ cliente }) => {
  test.setTimeout(90_000);
  let intentos = 0;
  for (let i = 0; i < 20; i++) {
    await expect
      .poll(async () => {
        intentos++;
        return (await cliente.get('carrito')).status();
      }, { intervals: [200], timeout: 10_000 })
      .toBe(200);
  }
  console.log('intentos para 20 lecturas con 200:', intentos);
});
