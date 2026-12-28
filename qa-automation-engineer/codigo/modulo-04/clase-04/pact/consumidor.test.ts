import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Pact, SpecificationVersion } from '@pact-foundation/pact';

const pacto = new Pact({
  consumer: 'interfaz-colmado',
  provider: 'api-colmado',
  dir: 'pactos',
  spec: SpecificationVersion.SPECIFICATION_VERSION_V4,
});

test('el consumidor pide el producto 1', async () => {
  await pacto
    .addInteraction()
    .given('existe el producto 1')
    .uponReceiving('una petición del producto 1')
    .withRequest('GET', '/api/v1/productos/1', (b) => {
      b.headers({ Accept: 'application/json' });
    })
    .willRespondWith(200, (b) => {
      b.headers({ 'Content-Type': 'application/json' });
      b.jsonBody({ id: 1, nombre: 'Aceite de oliva virgen extra 1 L', precio_centimos: 899 });
    })
    .executeTest(async (servidor) => {
      const res = await fetch(`${servidor.url}/api/v1/productos/1`, { headers: { Accept: 'application/json' } });
      const cuerpo: unknown = await res.json();
      assert.equal(res.status, 200);
      assert.deepEqual(cuerpo, { id: 1, nombre: 'Aceite de oliva virgen extra 1 L', precio_centimos: 899 });
    });
});
