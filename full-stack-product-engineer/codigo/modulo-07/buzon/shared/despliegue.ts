export type EntornoDeDespliegue = 'production' | 'preview' | 'development';

type Origen = Record<string, string | undefined>;

// Vercel pone VERCEL_ENV en cada despliegue. Fuera de Vercel no existe: cuenta como desarrollo.
// Un entorno personalizado (staging) también da `preview`: su nombre está en VERCEL_TARGET_ENV.
export function entornoDeDespliegue(origen: Origen = process.env): EntornoDeDespliegue {
  const valor = origen.VERCEL_ENV;
  return valor === 'production' || valor === 'preview' ? valor : 'development';
}

const CLAVE_LIVE = /^(sk|rk)_live_/;
const DIRECCION_LOCAL = /\/\/(localhost|127\.0\.0\.1)[:/]/;

function problemasDeClaves(entorno: EntornoDeDespliegue, origen: Origen): string[] {
  if (entorno !== 'production' && CLAVE_LIVE.test(origen.STRIPE_SECRET_KEY ?? '')) {
    return [`STRIPE_SECRET_KEY es una clave live en ${entorno}: solo Production cobra de verdad.`];
  }
  return [];
}

function problemasDeProduccion(entorno: EntornoDeDespliegue, origen: Origen): string[] {
  if (entorno !== 'production') return [];
  const problemas: string[] = [];
  if (!origen.CRON_SECRET) problemas.push('CRON_SECRET falta: el cron recibiría siempre 401.');
  if (origen.STRIPE_MOCK_URL) problemas.push('STRIPE_MOCK_URL está definida: Stripe iría al simulado.');
  for (const nombre of ['NEXT_PUBLIC_APP_URL', 'NEXT_PUBLIC_SUPABASE_URL']) {
    if (DIRECCION_LOCAL.test(origen[nombre] ?? '')) problemas.push(`${nombre} apunta a una dirección local.`);
  }
  return problemas;
}

// Lo que ningún entorno debe tener, por mucho que cada variable sea válida por separado.
export function comprobarDespliegue(origen: Origen = process.env): void {
  const entorno = entornoDeDespliegue(origen);
  const problemas = [...problemasDeClaves(entorno, origen), ...problemasDeProduccion(entorno, origen)];
  if (problemas.length > 0) {
    throw new Error(`Despliegue no válido (${entorno}):\n- ${problemas.join('\n- ')}`);
  }
}
