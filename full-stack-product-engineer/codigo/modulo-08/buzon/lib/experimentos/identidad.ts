import * as z from 'zod';

// La cookie que posthog-js guarda al aceptar: su nombre es `ph_<token>_posthog` y su valor, un JSON
// con el `distinct_id` del navegador (el id de Supabase, si la persona ya se identificó).
const CookieDePosthog = z.object({ distinct_id: z.string().min(1) });

export function distinctIdDeLasCookies(cookies: { name: string; value: string }[], token: string): string | null {
  const cookie = cookies.find((c) => c.name === `ph_${token}_posthog`);
  if (!cookie) return null; // sin cookie no hubo consentimiento: no se envía nada a PostHog
  try {
    const leida = CookieDePosthog.safeParse(JSON.parse(decodeURIComponent(cookie.value)));
    return leida.success ? leida.data.distinct_id : null;
  } catch {
    return null;
  }
}
