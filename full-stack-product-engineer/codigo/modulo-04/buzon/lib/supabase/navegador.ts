import { createBrowserClient } from '@supabase/ssr';
import type { Database } from '../../shared/database.types.ts';
import { entornoPublico } from '../../shared/env.ts';

// Solo para Client Components que hablan con Supabase desde el navegador. En el navegador el
// cliente es único, y con la clave publicable: nunca la secreta.
export function crearClienteNavegador() {
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: clave } = entornoPublico();
  return createBrowserClient<Database>(url, clave);
}
