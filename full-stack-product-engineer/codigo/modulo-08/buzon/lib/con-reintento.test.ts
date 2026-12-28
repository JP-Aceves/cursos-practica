import { describe, expect, it } from 'vitest';
import { conReintento } from './con-reintento.ts';

const falloDeSerializacion = Object.assign(new Error('could not serialize access'), { code: '40001' });

describe('conReintento', () => {
  it('repite la transacción entera cuando Postgres dice 40001', async () => {
    let llamadas = 0;
    const r = await conReintento(async () => {
      llamadas++;
      if (llamadas < 3) throw falloDeSerializacion;
      return 'hecho';
    });
    expect(r).toBe('hecho');
    expect(llamadas).toBe(3);
  });

  it('lee el código también en la causa del error', async () => {
    let llamadas = 0;
    await conReintento(async () => {
      llamadas++;
      if (llamadas === 1) throw new Error('envuelto', { cause: { code: '40P01' } });
    });
    expect(llamadas).toBe(2);
  });

  it('no repite un error que repetir no arregla', async () => {
    let llamadas = 0;
    await expect(
      conReintento(async () => {
        llamadas++;
        throw Object.assign(new Error('duplicado'), { code: '23505' });
      }),
    ).rejects.toThrow('duplicado');
    expect(llamadas).toBe(1);
  });

  it('se rinde tras el máximo de intentos', async () => {
    let llamadas = 0;
    await expect(
      conReintento(async () => {
        llamadas++;
        throw falloDeSerializacion;
      }, 2),
    ).rejects.toThrow('could not serialize');
    expect(llamadas).toBe(2);
  });
});
