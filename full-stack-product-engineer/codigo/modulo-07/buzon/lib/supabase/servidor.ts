import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from '../../shared/database.types.ts';
import { entornoPublico } from '../../shared/env.ts';

// Un cliente por petición: lleva las cookies de quien pide, y con ellas su JWT.
export async function crearClienteServidor() {
  const almacen = await cookies();
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: clave } = entornoPublico();
  return createServerClient<Database>(url, clave, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll(lista) {
        try {
          for (const { name, value, options } of lista) almacen.set(name, value, options);
        } catch {
          // Un Server Component no puede escribir cookies: las refresca proxy.ts.
        }
      },
    },
  });
}

export type ClienteServidor = Awaited<ReturnType<typeof crearClienteServidor>>;
