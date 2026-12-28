import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ErrorRepositorio, type Repositorio } from '../../lib/repositorio.ts';
import { repositorioSupabase } from '../../lib/repositorio-supabase.ts';
import { entrar, EQUIPOS, PERSONAS } from './clientes.ts';

let deAna: Repositorio;
let deCarla: Repositorio;
let deBruno: Repositorio;
const creadas: string[] = [];

beforeAll(async () => {
  const [ana, carla, bruno] = await Promise.all([entrar('ana'), entrar('carla'), entrar('bruno')]);
  deAna = repositorioSupabase(ana, EQUIPOS.aurora, PERSONAS.ana.id);
  deCarla = repositorioSupabase(carla, EQUIPOS.aurora, PERSONAS.carla.id);
  deBruno = repositorioSupabase(bruno, EQUIPOS.brisa, PERSONAS.bruno.id);
});

afterAll(async () => {
  const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
  if (creadas.length > 0) await sql`delete from public.sugerencias where id in ${sql(creadas)}`;
  await sql.end();
});

const sinFiltro = { estado: 'todas', q: '', archivadas: false, pagina: 1 } as const;

describe('Repositorio sobre Supabase', () => {
  it('lista las sugerencias de su equipo, con el total de votos y las más votadas primero', async () => {
    const lista = (await deAna.listar(sinFiltro)).filas;
    expect(lista.map((s) => [s.titulo, s.votos, s.etiquetas])).toEqual([
      ['Modo oscuro en el panel', 2, ['interfaz']],
      ['Exportar sugerencias a CSV', 1, ['integraciones', 'informes']],
    ]);
  });

  it('Bruno, con el id de equipo de Aurora, no ve nada: RLS filtra aunque la pantalla se equivoque', async () => {
    const equivocado = repositorioSupabase(await entrar('bruno'), EQUIPOS.aurora, PERSONAS.bruno.id);
    expect((await equivocado.listar(sinFiltro)).filas).toEqual([]);
    expect((await deBruno.listar(sinFiltro)).filas).toHaveLength(1);
  });

  it('filtra por estado y por texto, y el texto no es un patrón', async () => {
    expect((await deAna.listar({ ...sinFiltro, estado: 'planificada' })).filas).toHaveLength(1);
    expect((await deAna.listar({ ...sinFiltro, q: 'csv' })).filas).toHaveLength(1);
    expect((await deAna.listar({ ...sinFiltro, q: '%' })).filas).toHaveLength(0);
  });

  it('crea una sugerencia a nombre de quien la crea', async () => {
    const nueva = await deCarla.crear({ titulo: 'Atajos de teclado', etiquetas: ['interfaz', 'accesibilidad'] });
    creadas.push(nueva.id);
    expect(nueva).toMatchObject({ titulo: 'Atajos de teclado', votos: 0, estado: 'nueva', etiquetas: ['interfaz', 'accesibilidad'] });
  });

  it('votar dos veces deja un solo voto', async () => {
    const id = creadas[0]!;
    await deCarla.votar(id);
    const segundo = await deCarla.votar(id);
    expect(segundo.votos).toBe(1);
  });

  it('solo el admin cambia el estado y archiva', async () => {
    const id = creadas[0]!;
    await expect(deCarla.cambiarEstado(id, 'planificada')).rejects.toBeInstanceOf(ErrorRepositorio);
    const cambiada = await deAna.cambiarEstado(id, 'planificada');
    expect(cambiada.estado).toBe('planificada');
    await expect(deCarla.archivar(id)).rejects.toBeInstanceOf(ErrorRepositorio);
    await deAna.archivar(id);
    expect(((await deAna.listar(sinFiltro)).filas).map((s) => s.id)).not.toContain(id);
    expect(((await deAna.listar({ ...sinFiltro, archivadas: true })).filas).map((s) => s.id)).toContain(id);
  });

  it('obtener una sugerencia de otro equipo devuelve null', async () => {
    expect(await deBruno.obtener('a0000000-0000-4000-8000-000000000001')).toBeNull();
  });

  it('el resumen cuenta solo lo que ve', async () => {
    expect(await deBruno.resumen()).toEqual({ total: 1, nuevas: 1 });
  });
});
