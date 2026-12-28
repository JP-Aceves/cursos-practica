import type { NextRequest } from 'next/server';
import { refrescarSesion } from './lib/supabase/proxy.ts';

// Hace una sola cosa: refrescar la sesión. Quién puede ver qué se decide en lib/dal.ts.
export async function proxy(request: NextRequest) {
  return refrescarSesion(request);
}

export const config = {
  // La API pública y los webhooks no llevan sesión: no pasan por aquí.
  matcher: ['/((?!api/v1|api/webhooks|api/inngest|api/cron|rlx|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
