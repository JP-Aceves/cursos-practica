import postgres from 'postgres';
import { afterAll, describe, expect, it } from 'vitest';
import type { Rol } from '../../shared/auth.ts';
import { ErrorRepositorio } from '../../lib/repositorio.ts';
import { ErrorPermiso, servicioBuzon, type Contexto } from '../../lib/servicio-buzon.ts';
import { entrar, EQUIPOS, PERSONAS } from './clientes.ts';

const DE_AURORA = 'a0000000-0000-4000-8000-000000000002'; // «Exportar sugerencias a CSV»
const creadas: string[] = [];

afterAll(async () => {
  const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
  if (creadas.length > 0) await sql`delete from public.sugerencias where id in ${sql(creadas)}`;
  await sql.end();
});

async function contexto(persona: keyof typeof PERSONAS, equipoId: string, rol: Rol): Promise<Contexto> {
  return { cliente: await entrar(persona), usuarioId: PERSONAS[persona].id, equipoId, rol };
}

const sinFiltro = { estado: 'todas', q: '', archivadas: false, pagina: 1 } as const;

describe('Primera red: el rol, en el servicio', () => {
  it('un miembro recibe un error que se puede explicar', async () => {
    const carla = servicioBuzon(await contexto('carla', EQUIPOS.aurora, 'miembro'));
    await expect(carla.cambiarEstado(DE_AURORA, 'planificada')).rejects.toThrow(ErrorPermiso);
    await expect(carla.borrar(DE_AURORA)).rejects.toThrow('Solo el admin del equipo puede borrar sugerencias.');
  });

  it('un admin crea, clasifica y borra', async () => {
    const ana = servicioBuzon(await contexto('ana', EQUIPOS.aurora, 'admin'));
    const nueva = await ana.crear({ titulo: 'Plantillas de respuesta', etiquetas: [] });
    creadas.push(nueva.id);
    expect((await ana.cambiarEstado(nueva.id, 'planificada')).estado).toBe('planificada');
    await ana.borrar(nueva.id);
    expect(await ana.obtener(nueva.id)).toBeNull();
  });
});

describe('Segunda red: RLS, aunque el servicio se equivoque', () => {
  it('Carla con el rol admin falsificado pasa el servicio y la base la frena', async () => {
    const carlaFalsa = servicioBuzon(await contexto('carla', EQUIPOS.aurora, 'admin'));
    await expect(carlaFalsa.cambiarEstado(DE_AURORA, 'descartada')).rejects.toThrow(ErrorRepositorio);
    await expect(carlaFalsa.borrar(DE_AURORA)).rejects.toThrow('No se borró ninguna fila');
  });
});

describe('IDOR: Bruno cambia el id por el de una sugerencia de Aurora', () => {
  it('con su equipo y su rol: no la ve, no la toca', async () => {
    const bruno = servicioBuzon(await contexto('bruno', EQUIPOS.brisa, 'admin'));
    expect(await bruno.obtener(DE_AURORA)).toBeNull();
    await expect(bruno.cambiarEstado(DE_AURORA, 'descartada')).rejects.toThrow(ErrorRepositorio);
    await expect(bruno.archivar(DE_AURORA)).rejects.toThrow(ErrorRepositorio);
    await expect(bruno.borrar(DE_AURORA)).rejects.toThrow(ErrorRepositorio);
    await expect(bruno.votar(DE_AURORA)).rejects.toThrow(ErrorRepositorio);
  });

  it('con el equipo de Aurora en el contexto: ni lista, ni crea', async () => {
    const bruno = servicioBuzon(await contexto('bruno', EQUIPOS.aurora, 'admin'));
    expect((await bruno.listar(sinFiltro)).filas).toEqual([]);
    await expect(bruno.crear({ titulo: 'Sugerencia colada', etiquetas: [] })).rejects.toThrow(ErrorRepositorio);
  });

  it('la sugerencia de Aurora sigue como estaba', async () => {
    const ana = servicioBuzon(await contexto('ana', EQUIPOS.aurora, 'admin'));
    expect(await ana.obtener(DE_AURORA)).toMatchObject({ estado: 'nueva', votos: 1 });
  });
});
