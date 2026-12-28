import { it } from 'vitest';
import { informeDiario } from '../../src/trabajos/informe.ts';

it('ejecuta el informe y no comprueba nada', async () => {
  await informeDiario();
});
