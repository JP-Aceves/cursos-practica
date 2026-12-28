import { expect, test } from '@playwright/test';

test('falla en el primer intento y pasa en el reintento', async ({}, testInfo) => {
  expect(testInfo.retry).toBeGreaterThan(0);
});
