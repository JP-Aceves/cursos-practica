import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { almacenApiSupabase } from '../../lib/api/almacen-supabase.ts';
import { crearApi } from '../../lib/api/app.ts';
import { crearClave } from '../../lib/api/claves.ts';
import { crearRegistro } from '../../lib/api/registro.ts';
import { clienteAdmin } from '../../lib/supabase/admin.ts';
import { EQUIPOS, PERSONAS, entrar } from '../rls/clientes.ts';

const admin = clienteAdmin();
const publicados: string[] = [];
const tareas: Promise<unknown>[] = [];
const app = crearApi({
  almacen: almacenApiSupabase(admin),
  log: crearRegistro(),
  despuesDeResponder: (tarea) => void tareas.push(tarea),
  publicar: async (datos) => void publicados.push(datos.sugerenciaId),
});

let claveAurora = '';
let claveBrisa = '';
const sembradas: string[] = [];
const EJECUCION = Date.now();

async function nuevaClave(equipo: string, usuario: string, nombre: string) {
  const { clave, prefijo, hash } = crearClave();
  const { data, error } = await admin
    .from('api_keys')
    .insert({ team_id: equipo, creada_por: usuario, nombre, prefijo, hash })
    .select('id')
    .single();
  if (error) throw error;
  return { clave, id: data.id };
}

const conClave = (clave: string, extra: Record<string, string> = {}) => ({ authorization: `Bearer ${clave}`, ...extra });

beforeAll(async () => {
  claveAurora = (await nuevaClave(EQUIPOS.aurora, PERSONAS.ana.id, 'integración de prueba')).clave;
  claveBrisa = (await nuevaClave(EQUIPOS.brisa, PERSONAS.bruno.id, 'integración de prueba')).clave;
});

// La clave secreta no tiene GRANT de borrado: limpian los admins de cada equipo, con su sesión.
afterAll(async () => {
  const ana = await entrar('ana');
  const bruno = await entrar('bruno');
  await ana.from('sugerencias').delete().in('id', sembradas);
  await bruno.from('sugerencias').delete().like('titulo', `Carga ${EJECUCION} %`);
});

describe('API pública contra la base local', () => {
  it('crea, lee y detecta el duplicado', async () => {
    const titulo = `Exportar a PDF ${Date.now()}`;
    const alta = await app.request('/api/v1/sugerencias', {
      method: 'POST',
      headers: conClave(claveAurora, { 'content-type': 'application/json' }),
      body: JSON.stringify({ titulo, etiquetas: ['informes'] }),
    });
    expect(alta.status).toBe(201);
    const creada = await alta.json();
    sembradas.push(creada.id);
    expect(creada).toMatchObject({ titulo, origen: 'api', votos: 0, estado: 'nueva', clasificacion: null });
    expect(publicados).toContain(creada.id);

    const repetida = await app.request('/api/v1/sugerencias', {
      method: 'POST',
      headers: conClave(claveAurora, { 'content-type': 'application/json' }),
      body: JSON.stringify({ titulo: titulo.toUpperCase(), etiquetas: [] }),
    });
    expect(repetida.status).toBe(409);

    const leida = await app.request(urlDe(creada.id), { headers: conClave(claveAurora) });
    expect(leida.status).toBe(200);
    const deBrisa = await app.request(urlDe(creada.id), { headers: conClave(claveBrisa) });
    expect(deBrisa.status).toBe(404);
  });

  it('una clave revocada deja de valer', async () => {
    const { clave, id } = await nuevaClave(EQUIPOS.aurora, PERSONAS.ana.id, 'integración de prueba');
    const antes = await app.request('/api/v1/sugerencias?limit=1', { headers: conClave(clave) });
    expect(antes.status).toBe(200);
    // Revoca quien administra el equipo, con su sesión: lo decide la política, no el servidor.
    const ana = await entrar('ana');
    const revocada = await ana
      .from('api_keys')
      .update({ revocada_at: new Date().toISOString() })
      .eq('id', id)
      .select('id');
    expect(revocada.data).toHaveLength(1);
    const despues = await app.request('/api/v1/sugerencias?limit=1', { headers: conClave(clave) });
    expect(despues.status).toBe(401);
  });

  it('recorre 1.200 filas por páginas, y la Data API sin límite se queda en 1.000', async () => {
    const filas = Array.from({ length: 1200 }, (_, n) => ({
      team_id: EQUIPOS.brisa,
      titulo: `Carga ${EJECUCION} ${String(n).padStart(4, '0')}`,
      origen: 'api',
      created_at: new Date(Date.UTC(2026, 10, 1) + n * 1000).toISOString(),
    }));
    const { count: previas } = await admin
      .from('sugerencias')
      .select('*', { count: 'exact', head: true })
      .eq('team_id', EQUIPOS.brisa)
      .eq('archivada', false);
    const { error } = await admin.from('sugerencias').insert(filas);
    expect(error).toBeNull();

    const sinLimite = await admin.from('sugerencias').select('id').eq('team_id', EQUIPOS.brisa);
    console.log('filas que devuelve la Data API sin limit:', sinLimite.data?.length);
    expect(sinLimite.data).toHaveLength(1000);

    const vistas = new Set<string>();
    let cursor: string | null = null;
    let paginas = 0;
    do {
      const url: string = `/api/v1/sugerencias?limit=100${cursor ? `&cursor=${cursor}` : ''}`;
      const pagina = await (await app.request(url, { headers: conClave(claveBrisa) })).json();
      for (const item of pagina.items) vistas.add(item.id);
      cursor = pagina.nextCursor;
      paginas += 1;
    } while (cursor !== null);
    console.log('páginas:', paginas, 'sugerencias distintas:', vistas.size);
    expect(vistas.size).toBe((previas ?? 0) + 1200);
  });
});

function urlDe(id: string) {
  return `/api/v1/sugerencias/${id}`;
}
