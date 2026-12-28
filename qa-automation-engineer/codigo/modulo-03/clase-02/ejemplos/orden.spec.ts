import { test as base } from '@playwright/test';

const test = base.extend<{ a: string; b: string }, { w: string }>({
  w: [
    async ({}, use) => {
      console.log('w (worker): montaje');
      await use('w');
      console.log('w (worker): limpieza');
    },
    { scope: 'worker' },
  ],
  a: async ({}, use) => {
    console.log('a: montaje');
    await use('a');
    console.log('a: limpieza');
  },
  b: async ({ a }, use) => {
    console.log(`b (depende de ${a}): montaje`);
    await use('b');
    console.log('b: limpieza');
  },
});

test('pide b y w', async ({ b, w }) => {
  console.log(`el test corre con ${b} y ${w}`);
});

test('no pide ninguna', () => {
  console.log('el test corre sin fixtures');
});
