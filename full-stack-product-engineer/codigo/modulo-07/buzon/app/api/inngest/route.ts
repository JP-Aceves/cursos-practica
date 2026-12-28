import { serve } from 'inngest/next';
import { inngest } from '@/lib/inngest/eventos';
import { crearClasificarSugerencia } from '@/lib/inngest/funciones';
import { crearReconciliarSuscripciones } from '@/lib/inngest/reconciliar';
import { sincronizadorDeProduccion } from '@/lib/stripe/produccion';
import { clasificadorConModelo } from '@/lib/ia/clasificador';
import { clienteAdmin } from '@/lib/supabase/admin';
import { log } from '@/lib/log';

// Una función de Inngest dura lo que dura su ejecución, repartida en peticiones a esta ruta:
// el límite de Vercel (300 s en Hobby) cuenta por petición, no por el trabajo entero.
export const maxDuration = 300;

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    crearClasificarSugerencia({ admin: clienteAdmin, clasificar: clasificadorConModelo, topeDiario: 200 }),
    crearReconciliarSuscripciones({
      admin: clienteAdmin,
      sincronizar: (customerId) => sincronizadorDeProduccion()(customerId),
      alertar: (mensaje, detalle) => log('error', 'reconciliacion_con_diferencias', { mensaje, ...detalle }),
    }),
  ],
});
