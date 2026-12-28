import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../shared/database.types.ts';

export type Cliente = SupabaseClient<Database>;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publicable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

export const PERSONAS = {
  ana: { id: '11111111-1111-4111-8111-111111111111', email: 'ana@aurora.test' },
  carla: { id: '22222222-2222-4222-8222-222222222222', email: 'carla@aurora.test' },
  bruno: { id: '33333333-3333-4333-8333-333333333333', email: 'bruno@brisa.test' },
} as const;

export const EQUIPOS = {
  aurora: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  brisa: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
} as const;

const opciones = { auth: { persistSession: false, autoRefreshToken: false } };

export async function entrar(persona: keyof typeof PERSONAS): Promise<Cliente> {
  const cliente = createClient<Database>(url, publicable, opciones);
  const { error } = await cliente.auth.signInWithPassword({
    email: PERSONAS[persona].email,
    password: 'prueba-local-123',
  });
  if (error) throw error;
  return cliente;
}

export function sinSesion(): Cliente {
  return createClient<Database>(url, publicable, opciones);
}

// La clave secreta se salta RLS: solo para preparar y limpiar datos en los tests.
export function conClaveSecreta(): Cliente {
  return createClient<Database>(url, process.env.SUPABASE_SECRET_KEY!, opciones);
}
