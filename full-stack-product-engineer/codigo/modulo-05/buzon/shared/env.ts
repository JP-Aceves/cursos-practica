import * as z from 'zod';

const Publicas = z.object({
  NEXT_PUBLIC_APP_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().startsWith('sb_publishable_'),
});

const Secretas = z.object({
  SUPABASE_SECRET_KEY: z.string().startsWith('sb_secret_'),
  STRIPE_SECRET_KEY: z.string().startsWith('sk_'),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith('whsec_'),
  FORMULARIOS_WEBHOOK_SECRET: z.string().startsWith('whsec_'),
  ANTHROPIC_API_KEY: z.string().min(1),
  MODELO_IA: z.string().min(1),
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
