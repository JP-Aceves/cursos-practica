import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../shared/database.types.ts';
import { listarClientes, reconciliarLote, resumenVacio, sumar } from '../stripe/reconciliar.ts';
import type { Sincronizacion } from '../stripe/sincronizar.ts';
import { inngest, reconciliacionPedida } from './eventos.ts';

type Dependencias = {
  admin: () => SupabaseClient<Database>;
  sincronizar: (customerId: string) => Promise<Sincronizacion>;
  // Quien recibe el aviso propio: aquí un log de error; en producción, el canal que mire alguien.
  alertar: (mensaje: string, detalle: object) => void;
};

// Cada lote es un paso: si el lote 7 falla, los seis anteriores no se repiten. La función no sabe de
// horas: la dispara un evento, y quien lo publique cada noche (el cron del módulo 07) decide cuándo.
export function crearReconciliarSuscripciones({ admin, sincronizar, alertar }: Dependencias) {
  return inngest.createFunction(
    { id: 'reconciliar-suscripciones', triggers: [reconciliacionPedida], retries: 2 },
    async ({ step }) => {
      const lotes = await step.run('listar-clientes', () => listarClientes(admin()));
      let total = resumenVacio();
      for (const [i, lote] of lotes.entries()) {
        const parcial = await step.run(`lote-${i}`, () => reconciliarLote(lote, sincronizar));
        total = sumar(total, parcial);
      }
      if (total.corregidos.length > 0 || total.fallidos.length > 0) {
        alertar('La reconciliación de Stripe encontró diferencias', total);
      }
      return { revisados: total.revisados, corregidos: total.corregidos.length, fallidos: total.fallidos.length };
    },
  );
}
