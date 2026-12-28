import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { Rol } from '../shared/auth.ts';
import { crearClienteServidor } from './supabase/servidor.ts';
import { servicioBuzon, type Contexto } from './servicio-buzon.ts';

export type Sesion = { usuarioId: string; email: string | null };

// getClaims() comprueba la firma del JWT con las claves públicas de Auth; getSession() solo lo lee.
// `cache` de React: una sola comprobación por render, aunque la pidan varios componentes.
export const leerSesion = cache(async (): Promise<Sesion | null> => {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data) return null;
  return { usuarioId: data.claims.sub, email: data.claims.email ?? null };
});

export async function verificarSesion(): Promise<Sesion> {
  const sesion = await leerSesion();
  if (!sesion) redirect('/entrar');
  return sesion;
}

// El equipo activo es el primero al que perteneces. El rol sale de la base en cada petición,
// no de un campo del formulario ni de una cookie.
export const buscarContexto = cache(async (): Promise<Contexto | null> => {
  const sesion = await leerSesion();
  if (!sesion) return null;
  const cliente = await crearClienteServidor();
  const { data, error } = await cliente
    .from('memberships')
    .select('team_id, rol')
    .eq('user_id', sesion.usuarioId)
    .order('created_at')
    .limit(1)
    .maybeSingle();
  if (error) throw new Error('No se pudo leer el equipo', { cause: error });
  if (!data) return null;
  return { cliente, usuarioId: sesion.usuarioId, equipoId: data.team_id, rol: Rol.parse(data.rol) };
});

export async function contextoActual(): Promise<Contexto> {
  await verificarSesion();
  const contexto = await buscarContexto();
  if (!contexto) redirect('/equipo/nuevo');
  return contexto;
}

// Lo único que las pantallas y las Server Actions importan para leer y escribir sugerencias.
export const servicioActual = cache(async () => servicioBuzon(await contextoActual()));
