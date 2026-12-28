import { describe, expect, it } from 'vitest';
import { reconciliarLote } from '../../lib/stripe/reconciliar.ts';
import { crearSincronizador } from '../../lib/stripe/sincronizar.ts';
import type { Instantanea } from '../../lib/stripe/estado.ts';
import { conClaveSecreta } from '../rls/clientes.ts';
import { clienteNuevo, equipoNuevo, filaDe, ligar } from './equipos.ts';

const admin = conClaveSecreta();

const activa = (id: string): Instantanea => ({
  id,
  status: 'active',
  created: 1_780_000_000,
  cancel_at: null,
  cancel_at_period_end: false,
  ended_at: null,
  items: { data: [{ current_period_end: 1_800_000_000 }] },
});

describe('reconciliarLote', () => {
  it('corrige al que perdió un evento, deja en paz al que está al día y sigue tras un fallo', async () => {
    const perdido = await equipoNuevo('Evento perdido');
    const alDia = await equipoNuevo('Al día');
    const roto = await equipoNuevo('Stripe falla');
    const [cPerdido, cAlDia, cRoto] = [clienteNuevo(), clienteNuevo(), clienteNuevo()] as const;
    await ligar(perdido.id, cPerdido);
    await ligar(alDia.id, cAlDia);
    await ligar(roto.id, cRoto);

    const sincronizar = crearSincronizador({
      admin,
      listarSuscripciones: async (customerId) => {
        if (customerId === cRoto) throw new Error('Stripe responde 503');
        // El cliente «perdido» paga en Stripe y el webhook nunca llegó; el «al día» no tiene suscripción.
        return customerId === cPerdido ? [activa(`sub_${customerId}`)] : [];
      },
    });

    const resumen = await reconciliarLote([cPerdido, cAlDia, cRoto], sincronizar);
    expect(resumen.revisados).toBe(3);
    expect(resumen.corregidos).toEqual([cPerdido]);
    expect(resumen.fallidos).toEqual([{ customerId: cRoto, motivo: 'Stripe responde 503' }]);
    expect((await filaDe(perdido.id)).estado).toBe('pro');
    expect((await filaDe(alDia.id)).estado).toBe('gratuito');
  });

  it('una segunda pasada no corrige nada: la reconciliación es idempotente', async () => {
    const equipo = await equipoNuevo('Dos pasadas');
    const cliente = clienteNuevo();
    await ligar(equipo.id, cliente);
    const sincronizar = crearSincronizador({
      admin,
      listarSuscripciones: async (c) => [activa(`sub_${c}`)],
    });
    expect((await reconciliarLote([cliente], sincronizar)).corregidos).toEqual([cliente]);
    expect((await reconciliarLote([cliente], sincronizar)).corregidos).toEqual([]);
  });
});
