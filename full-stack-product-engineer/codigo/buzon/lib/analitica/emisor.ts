import 'server-only';
import { after } from 'next/server';
import { entornoPublico, entornoServidor } from '../../shared/env.ts';
import { emisorDeServidor } from './servidor.ts';

// El emisor con las piezas reales: el token público, el host de la UE y `after`.
export function emitirDesdeElServidor() {
  return emisorDeServidor({
    token: entornoPublico().NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN,
    host: entornoServidor().POSTHOG_HOST,
    programar: (tarea) => after(tarea),
  });
}
