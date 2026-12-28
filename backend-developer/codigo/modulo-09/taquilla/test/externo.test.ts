import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Interruptor, InterruptorAbierto, Presupuesto, SinPresupuesto, pedir } from '../src/externo.ts';

const sinEspera = async () => {};
const responder = (estados: number[]) => {
  let n = 0;
  return { llamar: async () => new Response('{}', { status: estados[Math.min(n++, estados.length - 1)] }), llamadas: () => n };
};

test('un 503 transitorio se reintenta y acaba bien', async () => {
  const f = responder([503, 503, 200]);
  const { res, intentos } = await pedir('http://x', { llamar: f.llamar, dormir: sinEspera });
  assert.equal(res.status, 200);
  assert.equal(intentos, 3);
});

test('un 404 no se reintenta', async () => {
  const f = responder([404]);
  const { intentos } = await pedir('http://x', { llamar: f.llamar, dormir: sinEspera });
  assert.equal(intentos, 1);
});

test('con el presupuesto agotado deja de reintentar', async () => {
  const f = responder([503]);
  const presupuesto = new Presupuesto(1, 0);
  await assert.rejects(pedir('http://x', { llamar: f.llamar, dormir: sinEspera, presupuesto }), SinPresupuesto);
  assert.equal(f.llamadas(), 2); // el intento inicial y el único reintento que pagó el presupuesto
});

test('el interruptor se abre tras cinco fallos y pasa a semiabierto tras el enfriamiento', async () => {
  let ahora = 0;
  const interruptor = new Interruptor(5, 5_000, () => ahora);
  const f = responder([503]);
  for (let i = 0; i < 5; i++) await pedir('http://x', { llamar: f.llamar, dormir: sinEspera, reintentos: 0, interruptor });
  assert.equal(interruptor.estado, 'abierto');
  await assert.rejects(pedir('http://x', { llamar: f.llamar, interruptor }), InterruptorAbierto);
  assert.equal(f.llamadas(), 5); // la sexta no salió
  ahora = 5_000;
  const ok = responder([200]);
  await pedir('http://x', { llamar: ok.llamar, interruptor });
  assert.equal(interruptor.estado, 'cerrado');
});

test('en semiabierto pasa una sola prueba y, si falla, el interruptor vuelve a abrirse', () => {
  let ahora = 0;
  const interruptor = new Interruptor(5, 5_000, () => ahora);
  for (let i = 0; i < 5; i++) interruptor.fallo();
  ahora = 5_000;
  assert.equal(interruptor.permitir(), true); // la prueba
  assert.equal(interruptor.permitir(), false); // nadie más mientras dura
  interruptor.fallo();
  assert.equal(interruptor.estado, 'abierto');
  assert.equal(interruptor.permitir(), false); // la espera vuelve a empezar
});

test('con el azar al máximo, la espera es el tope de cada intento y crece al doble', async () => {
  const esperas: number[] = [];
  const f = responder([503, 503, 503, 200]);
  await pedir('http://x', { llamar: f.llamar, azar: () => 1, dormir: async (ms) => void esperas.push(ms) });
  assert.deepEqual(esperas, [100, 200, 400]);
});
