import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { conClaveSecreta, entrar, EQUIPOS, PERSONAS, sinSesion, type Cliente } from './clientes.ts';

const SUGERENCIA_AURORA = 'a0000000-0000-4000-8000-000000000002';
const SUGERENCIA_BRISA = 'b0000000-0000-4000-8000-000000000001';

let ana: Cliente;
let carla: Cliente;
let bruno: Cliente;

beforeAll(async () => {
  [ana, carla, bruno] = await Promise.all([entrar('ana'), entrar('carla'), entrar('bruno')]);
});

describe('aislamiento entre equipos', () => {
  it('cada persona ve solo las sugerencias de su equipo', async () => {
    const deAna = await ana.from('sugerencias').select('id');
    const deBruno = await bruno.from('sugerencias').select('id');
    expect(deAna.data).toHaveLength(2);
    expect(deBruno.data?.map((s) => s.id)).toEqual([SUGERENCIA_BRISA]);
  });

  it('pedir por id una sugerencia ajena devuelve cero filas, no un error', async () => {
    const r = await bruno.from('sugerencias').select('id').eq('id', SUGERENCIA_AURORA);
    expect(r.error).toBeNull();
    expect(r.data).toEqual([]);
  });

  it('no se puede insertar en el equipo de otro', async () => {
    const r = await bruno.from('sugerencias').insert({
      team_id: EQUIPOS.aurora,
      autor_id: PERSONAS.bruno.id,
      titulo: 'Colada en otro equipo',
    });
    expect(r.error?.code).toBe('42501');
  });

  it('no se puede insertar a nombre de otra persona', async () => {
    const r = await carla.from('sugerencias').insert({
      team_id: EQUIPOS.aurora,
      autor_id: PERSONAS.ana.id,
      titulo: 'Suplantación de autor',
    });
    expect(r.error?.code).toBe('42501');
  });

  it('quien crea no fija el estado: el GRANT por columnas lo rechaza', async () => {
    const r = await carla.from('sugerencias').insert({
      team_id: EQUIPOS.aurora,
      autor_id: PERSONAS.carla.id,
      titulo: 'Ya nace planificada',
      estado: 'planificada',
    });
    expect(r.error?.code).toBe('42501');
  });

  it('ver perfiles: el propio y los del equipo, no los de otros equipos', async () => {
    const r = await ana.from('profiles').select('nombre').order('nombre');
    expect(r.data?.map((p) => p.nombre)).toEqual(['Ana', 'Carla']);
  });

  it('sin sesión, ninguna tabla responde', async () => {
    const r = await sinSesion().from('sugerencias').select('id');
    expect(r.error?.code).toBe('42501');
  });
});

describe('qué puede hacer cada rol', () => {
  it('un miembro no cambia el estado: el UPDATE afecta a cero filas', async () => {
    const r = await carla.from('sugerencias').update({ estado: 'descartada' }).eq('id', SUGERENCIA_AURORA).select();
    expect(r.error).toBeNull();
    expect(r.data).toEqual([]);
  });

  it('el admin sí lo cambia', async () => {
    const r = await ana.from('sugerencias').update({ estado: 'planificada' }).eq('id', SUGERENCIA_AURORA).select();
    expect(r.data).toHaveLength(1);
    await ana.from('sugerencias').update({ estado: 'nueva' }).eq('id', SUGERENCIA_AURORA);
  });

  it('solo el admin borra', async () => {
    const creada = await carla
      .from('sugerencias')
      .insert({
        team_id: EQUIPOS.aurora,
        autor_id: PERSONAS.carla.id,
        titulo: 'Sugerencia para borrar',
      })
      .select('id')
      .single();
    const id = creada.data!.id;
    const intento = await carla.from('sugerencias').delete().eq('id', id).select();
    expect(intento.data).toEqual([]);
    const borrado = await ana.from('sugerencias').delete().eq('id', id).select();
    expect(borrado.data).toHaveLength(1);
  });

  it('un admin cambia el rol de un miembro, pero no lo mueve de equipo', async () => {
    const rol = await ana.from('memberships').update({ rol: 'admin' }).eq('user_id', PERSONAS.carla.id).select();
    expect(rol.data).toHaveLength(1);
    await ana.from('memberships').update({ rol: 'miembro' }).eq('user_id', PERSONAS.carla.id);
    const mover = await ana.from('memberships').update({ team_id: EQUIPOS.brisa }).eq('user_id', PERSONAS.carla.id);
    expect(mover.error?.code).toBe('42501');
  });

  it('no se puede cambiar el equipo de una sugerencia propia hacia otro equipo', async () => {
    const r = await ana.from('sugerencias').update({ team_id: EQUIPOS.brisa }).eq('id', SUGERENCIA_AURORA).select();
    expect(r.error?.code).toBe('42501');
  });
});

describe('votos', () => {
  it('un voto por persona: el segundo falla con 23505', async () => {
    const primero = await carla.from('votos').insert({ sugerencia_id: SUGERENCIA_AURORA, user_id: PERSONAS.carla.id });
    const segundo = await carla.from('votos').insert({ sugerencia_id: SUGERENCIA_AURORA, user_id: PERSONAS.carla.id });
    expect(primero.error).toBeNull();
    expect(segundo.error?.code).toBe('23505');
    await carla.from('votos').delete().eq('sugerencia_id', SUGERENCIA_AURORA);
  });

  it('no se vota en otro equipo ni a nombre de otro', async () => {
    const ajena = await bruno.from('votos').insert({ sugerencia_id: SUGERENCIA_AURORA, user_id: PERSONAS.bruno.id });
    const suplantado = await carla.from('votos').insert({ sugerencia_id: SUGERENCIA_AURORA, user_id: PERSONAS.ana.id });
    expect(ajena.error?.code).toBe('42501');
    expect(suplantado.error?.code).toBe('42501');
  });
});

describe('subscriptions: nadie con sesión la escribe', () => {
  it('el equipo la lee', async () => {
    const r = await ana.from('subscriptions').select('estado').eq('team_id', EQUIPOS.aurora).single();
    expect(r.data?.estado).toBe('pro');
  });

  it('un admin no puede ponerse el plan Pro: no tiene GRANT de escritura', async () => {
    const r = await ana.from('subscriptions').update({ estado: 'gratuito' }).eq('team_id', EQUIPOS.aurora);
    expect(r.error?.code).toBe('42501');
    const alta = await bruno
      .from('subscriptions')
      .update({ estado: 'pro', renueva_el: '2027-01-01T00:00:00Z' })
      .eq('team_id', EQUIPOS.brisa);
    expect(alta.error?.code).toBe('42501');
  });

  it('el servidor, con la clave secreta, sí la escribe', async () => {
    const servidor = conClaveSecreta();
    const r = await servidor
      .from('subscriptions')
      .update({ estado: 'cancelado', termina_el: '2027-01-01T00:00:00Z' })
      .eq('team_id', EQUIPOS.brisa)
      .select();
    expect(r.error).toBeNull();
    expect(r.data).toHaveLength(1);
    await servidor.from('subscriptions').update({ estado: 'gratuito', termina_el: null }).eq('team_id', EQUIPOS.brisa);
  });

  it('la restricción CHECK rechaza un «pro» sin fecha de renovación', async () => {
    const r = await conClaveSecreta().from('subscriptions').update({ estado: 'pro' }).eq('team_id', EQUIPOS.brisa);
    expect(r.error?.code).toBe('23514');
  });
});

describe('funciones', () => {
  let creados: string[] = [];

  // La clave secreta no tiene GRANT sobre `teams`: la limpieza entra por la conexión directa.
  afterAll(async () => {
    const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
    if (creados.length > 0) await sql`delete from public.teams where id in ${sql(creados)}`;
    await sql.end();
  });

  it('crear_equipo deja a quien lo crea como admin, con suscripción gratuita', async () => {
    const r = await carla.rpc('crear_equipo', { nombre_equipo: 'Equipo de prueba' });
    expect(r.error).toBeNull();
    creados = [r.data!];
    const yo = await carla.from('memberships').select('rol').eq('team_id', r.data!).single();
    const plan = await carla.from('subscriptions').select('estado').eq('team_id', r.data!).single();
    expect(yo.data?.rol).toBe('admin');
    expect(plan.data?.estado).toBe('gratuito');
  });

  it('sin sesión, crear_equipo no se puede ni llamar', async () => {
    const r = await sinSesion().rpc('crear_equipo', { nombre_equipo: 'Anónimo' });
    expect(r.error?.code).toBe('42501');
  });

  it('las funciones de privado no existen para la Data API', async () => {
    const r = await ana.schema('privado' as never).rpc('es_miembro' as never, { equipo: EQUIPOS.brisa } as never);
    expect(r.error).not.toBeNull();
  });
});
