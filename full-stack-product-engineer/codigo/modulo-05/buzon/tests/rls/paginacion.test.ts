import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TAMANO_PAGINA } from '../../lib/repositorio.ts';
import { servicioBuzon } from '../../lib/servicio-buzon.ts';
import { entrar, EQUIPOS, PERSONAS } from './clientes.ts';

const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
const TOTAL_NUEVAS = 1500;

beforeAll(async () => {
  await sql`
    insert into public.sugerencias (team_id, autor_id, titulo, created_at)
    select ${EQUIPOS.aurora}, ${PERSONAS.carla.id}, 'Carga ' || n, now() - (n || ' seconds')::interval
    from generate_series(1, ${TOTAL_NUEVAS}) n`;
});

afterAll(async () => {
  await sql`delete from public.sugerencias where titulo like 'Carga %'`;
  await sql.end();
});

describe('La Data API corta en silencio en max_rows', () => {
  it('un select sin límite devuelve 1000 filas y ningún error', async () => {
    const ana = await entrar('ana');
    const { data, error } = await ana.from('sugerencias').select('id').eq('team_id', EQUIPOS.aurora);
    expect(error).toBeNull();
    expect(data).toHaveLength(1000);
    const { count } = await ana.from('sugerencias').select('*', { count: 'exact', head: true }).eq('team_id', EQUIPOS.aurora);
    expect(count).toBe(TOTAL_NUEVAS + 2);
  });

  it('listar pagina: páginas completas, sin repetidos y la última con resto', async () => {
    const ana = servicioBuzon({ cliente: await entrar('ana'), usuarioId: PERSONAS.ana.id, equipoId: EQUIPOS.aurora, rol: 'admin' });
    const filtro = { estado: 'todas', q: '', archivadas: false } as const;
    const primera = await ana.listar({ ...filtro, pagina: 1 });
    expect(primera.filas).toHaveLength(TAMANO_PAGINA);
    expect(primera.hayMas).toBe(true);
    const ultimaPagina = Math.ceil((TOTAL_NUEVAS + 2) / TAMANO_PAGINA);
    const ultima = await ana.listar({ ...filtro, pagina: ultimaPagina });
    expect(ultima.filas).toHaveLength((TOTAL_NUEVAS + 2) % TAMANO_PAGINA || TAMANO_PAGINA);
    expect(ultima.hayMas).toBe(false);
    const ids = new Set<string>();
    for (const pagina of [1, 2, 3, 4]) for (const s of (await ana.listar({ ...filtro, pagina })).filas) ids.add(s.id);
    expect(ids.size).toBe(4 * TAMANO_PAGINA);
  });
});
