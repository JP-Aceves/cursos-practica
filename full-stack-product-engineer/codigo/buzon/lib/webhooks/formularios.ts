import * as z from 'zod';
import { NuevaSugerencia } from '../../shared/sugerencias.ts';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../shared/database.types.ts';
import type { DatosSugerenciaCreada } from '../inngest/eventos.ts';
import { firmaValidaConPaquete, type Verificador } from './firma.ts';

const PROVEEDOR = 'formularios';

const EventoFormulario = z.object({
  type: z.string(),
  data: z.object({ equipo: z.uuid(), ...NuevaSugerencia.shape }),
});

export type Resultado = 'creado' | 'repetido' | 'equipo-desconocido';

export type Registro = {
  eventoId: string;
  tipo: string;
  equipoId: string;
  titulo: string;
  etiquetas: string[];
};

// La puerta de los eventos ya vistos y la creación, en una sola transacción de la base.
// Un evento repetido devuelve la sugerencia que creó la primera vez.
export type RegistrarEvento = (registro: Registro) => Promise<{ resultado: Resultado; sugerenciaId: string | null }>;

export type Dependencias = {
  secreto: string;
  registrar: RegistrarEvento;
  // Avisa de que hay una sugerencia por clasificar. Se publica también en los repetidos.
  publicar: (datos: DatosSugerenciaCreada) => Promise<void>;
  verificar?: Verificador;
};

const responder = (estado: number, cuerpo?: object) =>
  cuerpo === undefined ? new Response(null, { status: estado }) : Response.json(cuerpo, { status: estado });

export async function recibirFormulario(peticion: Request, deps: Dependencias): Promise<Response> {
  // 1. Los bytes tal como llegaron: nada de `peticion.json()` antes de verificar.
  const bytes = new Uint8Array(await peticion.arrayBuffer());
  const verificar = deps.verificar ?? firmaValidaConPaquete;
  if (!verificar(bytes, peticion.headers, deps.secreto)) return responder(401);

  // 2. Recién ahora se lee: un cuerpo firmado que no es JSON es un fallo del emisor.
  let evento: unknown;
  try {
    evento = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return responder(400);
  }
  const tipo = z.object({ type: z.string() }).safeParse(evento);
  if (!tipo.success) return responder(400);
  // Un tipo que no conoces se acepta y se ignora: si no, el emisor reintenta días un evento inútil.
  if (tipo.data.type !== 'formulario.enviado') return responder(200, { resultado: 'ignorado' });

  const datos = EventoFormulario.safeParse(evento);
  if (!datos.success) return responder(422, { errores: z.flattenError(datos.error).fieldErrors });

  // 3. Un solo paso rápido; si falla, el error sube y el emisor reintenta con el mismo id.
  const { resultado, sugerenciaId } = await deps.registrar({
    eventoId: peticion.headers.get('webhook-id')!,
    tipo: datos.data.type,
    equipoId: datos.data.data.equipo,
    titulo: datos.data.data.titulo,
    etiquetas: datos.data.data.etiquetas,
  });
  // Publicar con el mismo id de evento es seguro: si el aviso falló la primera vez, el
  // reintento del emisor lo repite y Inngest descarta el duplicado.
  if (sugerenciaId !== null) {
    await deps.publicar({ sugerenciaId, equipoId: datos.data.data.equipo });
  }
  return responder(200, { resultado });
}

export function registrarEnSupabase(admin: SupabaseClient<Database>): RegistrarEvento {
  return async (registro) => {
    const { data, error } = await admin.rpc('registrar_sugerencia_externa', {
      p_proveedor: PROVEEDOR,
      p_evento_id: registro.eventoId,
      p_tipo: registro.tipo,
      p_team_id: registro.equipoId,
      p_titulo: registro.titulo,
      p_etiquetas: registro.etiquetas,
      p_origen: 'formulario',
    });
    if (error) throw new Error(`registrar el evento: ${error.message}`, { cause: error });
    const fila = data[0];
    return {
      resultado: z.enum(['creado', 'repetido', 'equipo-desconocido']).parse(fila?.resultado),
      sugerenciaId: fila?.sugerencia_id ?? null,
    };
  };
}
