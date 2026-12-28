import { describe, expect, it, vi } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import type Stripe from 'stripe';
import type { Database } from '../../shared/database.types.ts';
import { suprimirEnPostHog, suprimirPersona } from '../../lib/privacidad/suprimir.ts';
import { conClaveSecreta } from '../rls/clientes.ts';
import { clienteNuevo, ligar } from '../pagos/equipos.ts';

const admin = conClaveSecreta();

// Una cuenta nueva que crea su equipo y escribe una sugerencia como lo haría desde la aplicación:
// con su sesión y por `crear_equipo`, porque el servidor no tiene permiso para insertar equipos.
async function personaConEquipo(nombre: string, correo: string) {
  const { data, error } = await admin.auth.admin.createUser({ email: correo, password: 'una-clave-larga-de-prueba', email_confirm: true, user_metadata: { nombre } });
  if (error) throw error;
  const yo = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  await yo.auth.signInWithPassword({ email: correo, password: 'una-clave-larga-de-prueba' });
  const equipo = await yo.rpc('crear_equipo', { nombre_equipo: `Equipo de ${nombre}` });
  if (equipo.error) throw equipo.error;
  const idea = await yo.from('sugerencias').insert({ team_id: equipo.data, autor_id: data.user.id, titulo: `Idea de ${nombre}` });
  if (idea.error) throw idea.error;
  return { id: data.user.id, equipoId: equipo.data };
}

// Un PostHog de mentira que apunta las peticiones; un Stripe de mentira que apunta lo que se borra.
function dobles() {
  const peticiones: string[] = [];
  const peticion = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const ruta = String(url);
    peticiones.push(`${init?.method ?? 'GET'} ${ruta.replace('https://eu.posthog.com', '')}`);
    return ruta.includes('distinct_id=')
      ? Response.json({ results: [{ id: '0190a000-0000-7000-8000-000000000001' }] })
      : new Response(null, { status: 202 });
  }) as unknown as typeof fetch;
  const borrados: string[] = [];
  const stripe = {
    customers: { del: vi.fn(async (id: string) => { borrados.push(id); return { id, object: 'customer', deleted: true }; }) },
  } as unknown as Pick<Stripe, 'customers'>;
  return { peticiones, peticion, borrados, stripe };
}

describe('suprimir a una persona', () => {
  it('PostHog: busca por distinct_id y borra con eventos y grabaciones', async () => {
    const { peticiones, peticion } = dobles();
    const r = await suprimirEnPostHog({ host: 'https://eu.posthog.com', proyecto: '123', claveDeApi: 'phx_prueba', peticion }, 'persona-1');
    expect(r).toBe('borrada');
    expect(peticiones).toEqual([
      'GET /api/projects/123/persons/?distinct_id=persona-1',
      'DELETE /api/projects/123/persons/0190a000-0000-7000-8000-000000000001/?delete_events=true&delete_recordings=true',
    ]);
  });

  it('una persona sola en su equipo se va con él: cuenta, equipo y cliente de Stripe; lo suyo no queda', async () => {
    const { id, equipoId } = await personaConEquipo('Ernesto', `ernesto${Date.now()}@demo.test`);
    await ligar(equipoId, clienteNuevo());
    const { peticion, stripe, borrados } = dobles();
    const r = await suprimirPersona({ admin, stripe, posthog: { host: 'https://eu.posthog.com', proyecto: '123', claveDeApi: 'phx_prueba', peticion } }, id);
    expect(r).toEqual({ posthog: 'borrada', equiposBorrados: [equipoId] });
    expect(borrados).toHaveLength(1);
    expect((await admin.auth.admin.getUserById(id)).data.user).toBeNull();
    expect((await admin.from('teams').select('id').eq('id', equipoId)).data).toEqual([]);
  });
});
