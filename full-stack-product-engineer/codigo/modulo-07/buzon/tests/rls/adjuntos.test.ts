import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { conClaveSecreta, entrar, EQUIPOS, PERSONAS, sinSesion, type Cliente } from './clientes.ts';

const SUGERENCIA_AURORA = 'a0000000-0000-4000-8000-000000000002';

// Un PNG válido de 1×1 píxel.
const PNG = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='),
  (c) => c.charCodeAt(0),
);

let ana: Cliente;
let carla: Cliente;
let bruno: Cliente;
const subidos: string[] = [];

beforeAll(async () => {
  [ana, carla, bruno] = await Promise.all([entrar('ana'), entrar('carla'), entrar('bruno')]);
});

afterAll(async () => {
  const servidor = conClaveSecreta();
  if (subidos.length > 0) await servidor.storage.from('adjuntos').remove(subidos);
  // `service_role` no tiene GRANT sobre `adjuntos`: la limpieza entra por la conexión directa.
  const sql = postgres(process.env.DATABASE_URL!, { prepare: false });
  await sql`delete from public.adjuntos where sugerencia_id = ${SUGERENCIA_AURORA}`;
  await sql.end();
});

async function adjuntar(cliente: Cliente, quien: keyof typeof PERSONAS) {
  const fila = await cliente
    .from('adjuntos')
    .insert({
      team_id: EQUIPOS.aurora,
      sugerencia_id: SUGERENCIA_AURORA,
      nombre: 'pantallazo.png',
      tipo: 'image/png',
      bytes: PNG.byteLength,
      subido_por: PERSONAS[quien].id,
    })
    .select('id')
    .single();
  if (fila.error) throw fila.error;
  const ruta = `${EQUIPOS.aurora}/${fila.data.id}`;
  const subida = await cliente.storage.from('adjuntos').upload(ruta, PNG, { contentType: 'image/png' });
  if (subida.error === null) subidos.push(ruta);
  return { ruta, subida };
}

describe('adjuntos privados', () => {
  it('un miembro sube a la carpeta de su equipo y lo lee con una URL firmada', async () => {
    const { ruta, subida } = await adjuntar(carla, 'carla');
    expect(subida.error).toBeNull();
    const firmada = await carla.storage.from('adjuntos').createSignedUrl(ruta, 60);
    expect(firmada.error).toBeNull();
    const respuesta = await fetch(firmada.data!.signedUrl);
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('content-type')).toBe('image/png');
  });

  it('el mismo fichero, sin URL firmada, no se descarga sin sesión', async () => {
    const ruta = subidos[0]!;
    const r = await sinSesion().storage.from('adjuntos').download(ruta);
    expect(r.error).not.toBeNull();
  });

  it('otro equipo no sube a la carpeta de Aurora ni la ve', async () => {
    const intento = await bruno.storage
      .from('adjuntos')
      .upload(`${EQUIPOS.aurora}/colada.png`, PNG, { contentType: 'image/png' });
    expect(intento.error?.message).toBe('new row violates row-level security policy');
    const firmada = await bruno.storage.from('adjuntos').createSignedUrl(subidos[0]!, 60);
    expect(firmada.error).not.toBeNull();
  });

  it('el bucket rechaza lo que no es imagen o PDF', async () => {
    const r = await carla.storage
      .from('adjuntos')
      .upload(`${EQUIPOS.aurora}/script.js`, new Blob(['alert(1)']), { contentType: 'text/javascript' });
    expect(r.error?.message).toMatch(/mime type/i);
  });

  it('sobrescribir con upsert exige UPDATE: solo el admin lo tiene', async () => {
    const ruta = subidos[0]!;
    const deCarla = await carla.storage.from('adjuntos').upload(ruta, PNG, { contentType: 'image/png', upsert: true });
    const deAna = await ana.storage.from('adjuntos').upload(ruta, PNG, { contentType: 'image/png', upsert: true });
    expect(deCarla.error?.message).toBe('new row violates row-level security policy');
    expect(deAna.error).toBeNull();
  });

  it('quien subió un fichero lo borra; otro miembro no', async () => {
    const { ruta } = await adjuntar(carla, 'carla');
    const deBruno = await bruno.storage.from('adjuntos').remove([ruta]);
    expect(deBruno.data).toEqual([]);
    const propio = await carla.storage.from('adjuntos').remove([ruta]);
    expect(propio.data).toHaveLength(1);
  });

  it('un adjunto no puede colgar de una sugerencia de otro equipo', async () => {
    const r = await bruno.from('adjuntos').insert({
      team_id: EQUIPOS.brisa,
      sugerencia_id: SUGERENCIA_AURORA,
      nombre: 'cruzado.png',
      tipo: 'image/png',
      bytes: 10,
      subido_por: PERSONAS.bruno.id,
    });
    expect(r.error?.code).toBe('23503');
  });
});
