import { afterEach, describe, expect, it, vi } from 'vitest';
import { esLlamadaDeCron, pedirReconciliacion } from './cron.ts';
import { inngest } from './inngest/eventos.ts';

const secreto = 'una-cadena-aleatoria-larga';

describe('esLlamadaDeCron', () => {
  it('acepta el Bearer con el secreto', () => {
    expect(esLlamadaDeCron(`Bearer ${secreto}`, secreto)).toBe(true);
  });

  it('rechaza sin cabecera, con otro secreto o sin secreto configurado', () => {
    expect(esLlamadaDeCron(null, secreto)).toBe(false);
    expect(esLlamadaDeCron('Bearer otro-secreto-distinto!!', secreto)).toBe(false);
    expect(esLlamadaDeCron('Bearer undefined', undefined)).toBe(false);
    expect(esLlamadaDeCron('Bearer ', '')).toBe(false);
  });

  it('rechaza el secreto sin el prefijo Bearer', () => {
    expect(esLlamadaDeCron(secreto, secreto)).toBe(false);
  });
});

describe('pedirReconciliacion', () => {
  afterEach(() => vi.restoreAllMocks());

  it('publica un solo evento sin datos, con el día UTC en el id', async () => {
    const enviar = vi.spyOn(inngest, 'send').mockResolvedValue({ ids: ['01JEVENTO'] });
    const ids = await pedirReconciliacion(new Date('2026-12-01T03:00:20Z'));
    expect(ids).toEqual(['01JEVENTO']);
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(enviar.mock.calls[0]?.[0]).toMatchObject({
      name: 'stripe/reconciliacion.pedida',
      id: 'reconciliacion-2026-12-01',
      data: {},
    });
  });
});
