import * as z from 'zod';

const Publicas = z.object({
  NEXT_PUBLIC_APP_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().startsWith('sb_publishable_'),
  // Sin token no hay analítica: en desarrollo y en la CI el Buzón funciona igual, sin enviar nada.
  NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN: z.string().startsWith('phc_').optional(),
});

const Secretas = z.object({
  SUPABASE_SECRET_KEY: z.string().startsWith('sb_secret_'),
  // `sk_` es la clave secreta con todos los permisos; `rk_` es una clave restringida, la que Stripe recomienda.
  STRIPE_SECRET_KEY: z.string().regex(/^(sk|rk)_(test|live)_/, 'tiene que empezar por sk_test_, sk_live_, rk_test_ o rk_live_'),
  // El `price_…` del plan Pro: el del sandbox y el de producción son distintos y no van en el código.
  STRIPE_PRICE_PRO: z.string().startsWith('price_'),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith('whsec_'),
  FORMULARIOS_WEBHOOK_SECRET: z.string().startsWith('whsec_'),
  ANTHROPIC_API_KEY: z.string().min(1),
  MODELO_IA: z.string().min(1),
  // Dónde envía el servidor sus eventos: la región de la UE. El navegador no la usa (va por el proxy).
  POSTHOG_HOST: z.url().default('https://eu.i.posthog.com'),
  // Solo la envía Vercel a Production; Vercel recomienda 16 caracteres como mínimo.
  CRON_SECRET: z.string().min(16).optional(),
});

export type EntornoPublico = z.output<typeof Publicas>;
export type EntornoServidor = EntornoPublico & z.output<typeof Secretas>;

type Origen = Record<string, string | undefined>;

function comprobar<T extends z.ZodType>(esquema: T, origen: Origen, nombre: string): z.output<T> {
  const resultado = esquema.safeParse(origen);
  if (!resultado.success) {
    throw new Error(`Variables de entorno ${nombre} no válidas:\n${z.prettifyError(resultado.error)}`, {
      cause: resultado.error,
    });
  }
  return resultado.data;
}

// Next.js solo sustituye `process.env.NEXT_PUBLIC_X` cuando se escribe tal cual:
// por eso el objeto se arma con cada variable por su nombre.
export function entornoPublico(): EntornoPublico {
  return comprobar(
    Publicas,
    {
      NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN: process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN,
    },
    'públicas',
  );
}

export function entornoServidor(origen: Origen = process.env): EntornoServidor {
  return {
    ...comprobar(Publicas, origen, 'públicas'),
    ...comprobar(Secretas, origen, 'secretas'),
  };
}
