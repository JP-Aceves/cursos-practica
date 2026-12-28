import { Webhook } from 'standardwebhooks';
import { afterAll, describe, expect, it } from 'vitest';
import { recibirFormulario, registrarEnSupabase } from '../../lib/webhooks/formularios.ts';
import { clienteAdmin } from '../../lib/supabase/admin.ts';
import { EQUIPOS, entrar } from '../rls/clientes.ts';

const admin = clienteAdmin();
const SECRETO = process.env.FORMULARIOS_WEBHOOK_SECRET!;
const EJECUCION = Date.now();
const idsUsados: string[] = [];
const publicados: string[] = [];
const deps = {
  secreto: SECRETO,
  registrar: registrarEnSupabase(admin),
  publicar: async (datos: { sugerenciaId: string }) => void publicados.push(datos.sugerenciaId),
};

function peticion(equipo: string, titulo: string, id: string) {
  idsUsados.push(id);
  const cuerpo = JSON.stringify({ type: 'formulario.enviado', data: { equipo, titulo, etiquetas: ['formulario'] } });
  const ahora = new Date();
  return new Request('http://localhost/api/webhooks/formularios', {
    method: 'POST',
    body: cuerpo,
    headers: {
      'content-type': 'application/json',
      'webhook-id': id,
      'webhook-timestamp': String(Math.floor(ahora.getTime() / 1000)),
      'webhook-signature': new Webhook(SECRETO).sign(id, ahora, cuerpo),
    },
  });
}

afterAll(async () => {
  await admin.from('webhook_events').delete().in('evento_id', idsUsados);
  const ana = await entrar('ana');
  await ana.from('sugerencias').delete().like('titulo', `Formulario ${EJECUCION}%`);
});

describe('webhook de formularios contra la base local', () => {
  it('el mismo evento dos veces crea una sola sugerencia', async () => {
    const id = `msg_${EJECUCION}_a`;
    const titulo = `Formulario ${EJECUCION} A`;
    const primera = await (await recibirFormulario(peticion(EQUIPOS.aurora, titulo, id), deps)).json();
    const segunda = await (await recibirFormulario(peticion(EQUIPOS.aurora, titulo, id), deps)).json();
    expect(primera).toEqual({ resultado: 'creado' });
    expect(segunda).toEqual({ resultado: 'repetido' });
    // Se avisa en las dos entregas y con la misma sugerencia: Inngest descarta el aviso repetido.
    expect(publicados).toHaveLength(2);
    expect(publicados[0]).toBe(publicados[1]);
    const { data } = await admin.from('sugerencias').select('origen, autor_id').eq('titulo', titulo);
    expect(data).toEqual([{ origen: 'formulario', autor_id: null }]);
  });

  it('cinco entregas simultáneas del mismo evento: una sola crea', async () => {
    const id = `msg_${EJECUCION}_b`;
    const titulo = `Formulario ${EJECUCION} B`;
    const respuestas = await Promise.all(
      Array.from({ length: 5 }, () => recibirFormulario(peticion(EQUIPOS.aurora, titulo, id), deps)),
    );
    const resultados = await Promise.all(respuestas.map(async (r) => (await r.json()).resultado));
    console.log('resultados simultáneos:', resultados.toSorted().join(', '));
    expect(resultados.filter((r) => r === 'creado')).toHaveLength(1);
    expect(resultados.filter((r) => r === 'repetido')).toHaveLength(4);
    const { count } = await admin.from('sugerencias').select('*', { count: 'exact', head: true }).eq('titulo', titulo);
    expect(count).toBe(1);
  });

  it('un equipo que no existe se anota y no se crea nada', async () => {
    const id = `msg_${EJECUCION}_c`;
    const respuesta = await recibirFormulario(
      peticion('cccccccc-cccc-4ccc-8ccc-cccccccccccc', `Formulario ${EJECUCION} C`, id),
      deps,
    );
    expect(await respuesta.json()).toEqual({ resultado: 'equipo-desconocido' });
    const { count } = await admin
      .from('webhook_events')
      .select('*', { count: 'exact', head: true })
      .eq('evento_id', id);
    expect(count).toBe(1);
  });
});
