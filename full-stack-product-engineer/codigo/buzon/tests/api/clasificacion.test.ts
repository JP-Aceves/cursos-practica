import { afterAll, describe, expect, it } from 'vitest';
import { anotarUso, guardarClasificacion, leerParaClasificar, usosDeHoy } from '../../lib/clasificacion/pasos.ts';
import { clienteAdmin } from '../../lib/supabase/admin.ts';
import { EQUIPOS, entrar } from '../rls/clientes.ts';

const admin = clienteAdmin();
const EJECUCION = `prueba-${Date.now()}`;
const creadas: string[] = [];

async function sugerencia(equipo: string, titulo: string) {
  const { data, error } = await admin
    .from('sugerencias')
    .insert({ team_id: equipo, titulo, origen: 'api' })
    .select('id')
    .single();
  if (error) throw error;
  creadas.push(data.id);
  return data.id;
}

afterAll(async () => {
  const ana = await entrar('ana');
  const bruno = await entrar('bruno');
  await ana.from('sugerencias').delete().in('id', creadas);
  await bruno.from('sugerencias').delete().in('id', creadas);
});

describe('pasos de la clasificación contra la base local', () => {
  it('Aurora (Pro) puede clasificar y Brisa (gratuito) no', async () => {
    const deAurora = await sugerencia(EQUIPOS.aurora, `Prueba de plan ${EJECUCION} A`);
    const deBrisa = await sugerencia(EQUIPOS.brisa, `Prueba de plan ${EJECUCION} B`);
    expect(await leerParaClasificar(admin, deAurora)).toMatchObject({ permitido: true });
    expect(await leerParaClasificar(admin, deBrisa)).toMatchObject({ permitido: false });
    expect(await leerParaClasificar(admin, crypto.randomUUID())).toBeNull();
  });

  it('guardar dos veces lo mismo deja una sola clasificación', async () => {
    const id = await sugerencia(EQUIPOS.aurora, `Prueba de guardado ${EJECUCION}`);
    const clasificacion = { categoria: 'error', urgencia: 3, resumen: 'Se rompe al exportar' } as const;
    await guardarClasificacion(admin, id, clasificacion);
    await guardarClasificacion(admin, id, clasificacion);
    const { data } = await admin
      .from('sugerencias_con_votos')
      .select('categoria, urgencia, resumen_ia')
      .eq('id', id)
      .single();
    expect(data).toEqual({ categoria: 'error', urgencia: 3, resumen_ia: 'Se rompe al exportar' });
  });

  it('un paso repetido no cuenta dos usos de la misma ejecución', async () => {
    const id = await sugerencia(EQUIPOS.aurora, `Prueba de uso ${EJECUCION}`);
    const antes = await usosDeHoy(admin, EQUIPOS.aurora);
    const uso = { equipoId: EQUIPOS.aurora, sugerenciaId: id, ejecucion: EJECUCION, tokens: { entrada: 100, salida: 20 } };
    await anotarUso(admin, uso);
    await anotarUso(admin, uso);
    expect(await usosDeHoy(admin, EQUIPOS.aurora)).toBe(antes + 1);
  });

  it('un usuario con sesión no lee ni escribe usos ni eventos', async () => {
    const ana = await entrar('ana');
    const usos = await ana.from('usos_ia').select('*');
    expect(usos.error?.code).toBe('42501');
    const eventos = await ana.from('webhook_events').select('*');
    expect(eventos.error?.code).toBe('42501');
  });
});
