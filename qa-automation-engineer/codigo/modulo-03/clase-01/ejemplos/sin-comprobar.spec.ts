import { expect, test } from '@playwright/test';
import { envioEsperado } from '../../src/envio.ts';

test('el envío de un pedido de 4999 céntimos', () => {
  expect(envioEsperado('4999', false)).toBe(499);
});
