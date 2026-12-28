import { after } from 'next/server';
import { almacenApiSupabase } from '@/lib/api/almacen-supabase';
import { crearApi } from '@/lib/api/app';
import { crearRegistro } from '@/lib/api/registro';
import { publicarSugerenciaCreada } from '@/lib/inngest/eventos';
import { clienteAdmin } from '@/lib/supabase/admin';

// Se crea en la primera petición: el build no necesita las variables de entorno.
let api: ReturnType<typeof crearApi> | undefined;
function obtenerApi() {
  api ??= crearApi({
    almacen: almacenApiSupabase(clienteAdmin()),
    log: crearRegistro(),
    // after() deja acabar la tarea cuando ya se envió la respuesta.
    despuesDeResponder: (tarea) => after(() => tarea),
    publicar: publicarSugerenciaCreada,
  });
  return api;
}

export const GET = (peticion: Request) => obtenerApi().fetch(peticion);
export const POST = (peticion: Request) => obtenerApi().fetch(peticion);
