import 'server-only';
import { PostHog } from 'posthog-node';
import { after } from 'next/server';
import { cookies } from 'next/headers';
import { entornoPublico, entornoServidor } from '../../shared/env.ts';
import { distinctIdDeLasCookies } from './identidad.ts';
import { varianteDePrecios, type Variante } from './variante.ts';

// La variante de esta petición, con las piezas reales: la cookie del navegador, el host de la UE y `after`.
export async function varianteDePreciosDeLaPeticion(): Promise<Variante> {
  const token = entornoPublico().NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  if (!token) return 'control';
  const distinctId = distinctIdDeLasCookies((await cookies()).getAll(), token);
  if (!distinctId) return 'control';
  const cliente = new PostHog(token, { host: entornoServidor().POSTHOG_HOST, flushAt: 1, flushInterval: 0 });
  after(() => cliente.shutdown());
  return varianteDePrecios(cliente, distinctId);
}
