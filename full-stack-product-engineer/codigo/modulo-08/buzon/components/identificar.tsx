'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { estadoActual, suscribirse } from '@/lib/analitica/consentimiento';
import { identificar } from '@/lib/analitica/cliente';

const activa = Boolean(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN);

// Une los eventos de este navegador con el id de Supabase, pero solo si la persona aceptó:
// un id que no cambia es un dato personal. Se vuelve a ejecutar si acepta más tarde.
export function Identificar({ usuarioId }: { usuarioId: string }) {
  const estado = useSyncExternalStore(suscribirse, estadoActual, () => 'desconocido' as const);
  useEffect(() => {
    if (activa && estado === 'granted') identificar(usuarioId);
  }, [estado, usuarioId]);
  return null;
}
