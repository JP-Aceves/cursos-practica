import { expect, test as base } from '@playwright/test';

const test = base.extend<{ preparado: string }>({
  preparado: async ({}, use) => {
    console.log('montaje');
    await use('listo');
    console.log('limpieza');
  },
});

test('un test que falla', async ({ preparado }) => {
  expect(preparado).toBe('otra cosa');
});
