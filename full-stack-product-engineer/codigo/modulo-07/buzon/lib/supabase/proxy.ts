import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import type { Database } from '../../shared/database.types.ts';
import { entornoPublico } from '../../shared/env.ts';

// Refresca la sesión: si el token de acceso caducó, pide uno nuevo y lo escribe en la petición
// (para los Server Components de esta misma vuelta) y en la respuesta (para el navegador).
export async function refrescarSesion(request: NextRequest) {
  let respuesta = NextResponse.next({ request });
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: clave } = entornoPublico();
  const supabase = createServerClient<Database>(url, clave, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(lista, cabeceras) {
        for (const { name, value } of lista) request.cookies.set(name, value);
        respuesta = NextResponse.next({ request });
        for (const { name, value, options } of lista) respuesta.cookies.set(name, value, options);
        // Cache-Control, Expires y Pragma: que ninguna CDN guarde una respuesta con la sesión de alguien.
        for (const [nombre, valor] of Object.entries(cabeceras)) respuesta.headers.set(nombre, valor);
      },
    },
  });
  await supabase.auth.getClaims();
  return respuesta;
}
