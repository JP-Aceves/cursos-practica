import { entornoServidor } from '@/shared/env';
import { publicarSugerenciaCreada } from '@/lib/inngest/eventos';
import { clienteAdmin } from '@/lib/supabase/admin';
import { recibirFormulario, registrarEnSupabase } from '@/lib/webhooks/formularios';

export async function POST(peticion: Request) {
  const entorno = entornoServidor();
  return recibirFormulario(peticion, {
    secreto: entorno.FORMULARIOS_WEBHOOK_SECRET,
    registrar: registrarEnSupabase(clienteAdmin()),
    publicar: publicarSugerenciaCreada,
  });
}
