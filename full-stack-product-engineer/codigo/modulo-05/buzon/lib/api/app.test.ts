import { Writable } from 'node:stream';
import { beforeEach, describe, expect, it } from 'vitest';
import { almacenApiMemoria, filaDeClave } from './almacen-memoria.ts';
import { crearApi } from './app.ts';
import type { DatosSugerenciaCreada } from '../inngest/eventos.ts';
import { crearRegistro } from './registro.ts';

const EQUIPO_AURORA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const EQUIPO_BRISA = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const PREFIJO_AURORA = 'AAAAAAAAAAAA';
const SECRETO_AURORA = 'a'.repeat(43);
const CLAVE_AURORA = `bz_${PREFIJO_AURORA}_${SECRETO_AURORA}`;
const CLAVE_BRISA = `bz_BBBBBBBBBBBB_${'b'.repeat(43)}`;

function montar() {
  const lineas: string[] = [];
  const destino = new Writable({
    write(trozo, _codificacion, listo) {
      lineas.push(trozo.toString());
      listo();
    },
  });
  const memoria = almacenApiMemoria({
    claves: [
      { ...filaDeClave(EQUIPO_AURORA, PREFIJO_AURORA, SECRETO_AURORA), prefijo: PREFIJO_AURORA },
      { ...filaDeClave(EQUIPO_BRISA, 'BBBBBBBBBBBB', 'b'.repeat(43)), prefijo: 'BBBBBBBBBBBB' },
    ],
  });
  const publicados: DatosSugerenciaCreada[] = [];
  const tareas: Promise<unknown>[] = [];
  const app = crearApi({
    almacen: memoria.almacen,
    log: crearRegistro(destino),
    despuesDeResponder: (tarea) => void tareas.push(tarea),
    publicar: async (datos) => void publicados.push(datos),
  });
  return { app, memoria, lineas, publicados, tareas };
}

const conClave = (clave: string, extra: Record<string, string> = {}) => ({
  authorization: `Bearer ${clave}`,
  ...extra,
});

function crear(app: ReturnType<typeof montar>['app'], titulo: string, clave = CLAVE_AURORA) {
  return app.request('/api/v1/sugerencias', {
    method: 'POST',
    headers: conClave(clave, { 'content-type': 'application/json' }),
    body: JSON.stringify({ titulo, etiquetas: ['api'] }),
  });
}

describe('API pública /api/v1', () => {
  let contexto: ReturnType<typeof montar>;
  beforeEach(() => {
    contexto = montar();
  });

  it('crea una sugerencia: 201, Location y el contrato', async () => {
    const respuesta = await crear(contexto.app, 'Exportar a CSV');
    expect(respuesta.status).toBe(201);
    const cuerpo = await respuesta.json();
    expect(respuesta.headers.get('location')).toBe(`/api/v1/sugerencias/${cuerpo.id}`);
    expect(cuerpo).toMatchObject({ titulo: 'Exportar a CSV', votos: 0, origen: 'api', estado: 'nueva' });
  });

  it('rechaza sin clave, con clave rara, desconocida o revocada: siempre el mismo 401', async () => {
    const sinClave = await contexto.app.request('/api/v1/sugerencias');
    expect(sinClave.status).toBe(401);
    expect(sinClave.headers.get('www-authenticate')).toBe('Bearer');
    expect((await sinClave.json()).type).toBe('https://buzon.example/problemas/no-autenticado');

    const casos = [
      'Bearer abc',
      `Bearer bz_${PREFIJO_AURORA}_${'x'.repeat(43)}`,
      `Bearer bz_ZZZZZZZZZZZZ_${SECRETO_AURORA}`,
    ];
    for (const autorizacion of casos) {
      const respuesta = await contexto.app.request('/api/v1/sugerencias', { headers: { authorization: autorizacion } });
      expect(respuesta.status).toBe(401);
    }

    contexto.memoria.claves[0]!.revocada = true;
    expect((await contexto.app.request('/api/v1/sugerencias', { headers: conClave(CLAVE_AURORA) })).status).toBe(401);
  });

  it('valida el cuerpo: 422 con un puntero por campo', async () => {
    const respuesta = await crear(contexto.app, 'ab');
    expect(respuesta.status).toBe(422);
    expect(respuesta.headers.get('content-type')).toContain('application/problem+json');
    const cuerpo = await respuesta.json();
    expect(cuerpo.errors[0].pointer).toBe('#/titulo');
  });

  it('un JSON roto es 400 y un campo que sobra es 422', async () => {
    const roto = await contexto.app.request('/api/v1/sugerencias', {
      method: 'POST',
      headers: conClave(CLAVE_AURORA, { 'content-type': 'application/json' }),
      body: '{"titulo":',
    });
    expect(roto.status).toBe(400);
    const sobra = await contexto.app.request('/api/v1/sugerencias', {
      method: 'POST',
      headers: conClave(CLAVE_AURORA, { 'content-type': 'application/json' }),
      body: JSON.stringify({ titulo: 'Con un campo de más', etiquetas: [], estado: 'planificada' }),
    });
    expect(sobra.status).toBe(422);
  });

  it('la misma sugerencia dos veces es un 409', async () => {
    await crear(contexto.app, 'Modo oscuro');
    const repetida = await crear(contexto.app, 'modo OSCURO');
    expect(repetida.status).toBe(409);
    expect((await repetida.json()).type).toBe('https://buzon.example/problemas/sugerencia-duplicada');
  });

  it('publica sugerencia/creada al crear y pide la clasificación con un 202', async () => {
    const creada = await (await crear(contexto.app, 'Notificaciones por correo')).json();
    expect(contexto.publicados).toEqual([{ sugerenciaId: creada.id, equipoId: EQUIPO_AURORA }]);
    const pedida = await contexto.app.request(`/api/v1/sugerencias/${creada.id}/clasificacion`, {
      method: 'POST',
      headers: conClave(CLAVE_AURORA),
    });
    expect(pedida.status).toBe(202);
    expect(await pedida.json()).toEqual({ estado: 'en-cola' });
    expect(contexto.publicados).toHaveLength(2);
    const deBrisa = await contexto.app.request(`/api/v1/sugerencias/${creada.id}/clasificacion`, {
      method: 'POST',
      headers: conClave(CLAVE_BRISA),
    });
    expect(deBrisa.status).toBe(404);
  });

  it('si el aviso falla, la sugerencia se crea igual: 201', async () => {
    const roto = crearApi({
      almacen: contexto.memoria.almacen,
      log: crearRegistro(new Writable({ write: (_t, _c, listo) => listo() })),
      despuesDeResponder: () => {},
      publicar: async () => {
        throw new Error('Inngest no responde');
      },
    });
    expect((await crear(roto, 'Aunque el aviso falle')).status).toBe(201);
  });

  it('anota el uso de la clave después de responder', async () => {
    await contexto.app.request('/api/v1/sugerencias', { headers: conClave(CLAVE_AURORA) });
    await Promise.all(contexto.tareas);
    expect(contexto.memoria.usos).toHaveLength(1);
  });

  it('un equipo no ve las sugerencias de otro', async () => {
    const creada = await (await crear(contexto.app, 'Solo de Aurora')).json();
    const deBrisa = await contexto.app.request(`/api/v1/sugerencias/${creada.id}`, { headers: conClave(CLAVE_BRISA) });
    expect(deBrisa.status).toBe(404);
    const lista = await (await contexto.app.request('/api/v1/sugerencias', { headers: conClave(CLAVE_BRISA) })).json();
    expect(lista.items).toEqual([]);
  });

  it('pagina con cursor sin repetir ni saltar, aunque entre una nueva a mitad', async () => {
    for (const titulo of ['uno', 'dos', 'tres', 'cuatro', 'cinco']) {
      await crear(contexto.app, `Sugerencia ${titulo}`);
      await new Promise((resuelto) => setTimeout(resuelto, 2));
    }
    const primera = await (
      await contexto.app.request('/api/v1/sugerencias?limit=2', { headers: conClave(CLAVE_AURORA) })
    ).json();
    expect(primera.items).toHaveLength(2);
    await crear(contexto.app, 'Sugerencia seis, llegada tarde');
    const segunda = await (
      await contexto.app.request(`/api/v1/sugerencias?limit=2&cursor=${primera.nextCursor}`, {
        headers: conClave(CLAVE_AURORA),
      })
    ).json();
    const tercera = await (
      await contexto.app.request(`/api/v1/sugerencias?limit=2&cursor=${segunda.nextCursor}`, {
        headers: conClave(CLAVE_AURORA),
      })
    ).json();
    const titulos = [...primera.items, ...segunda.items, ...tercera.items].map((s: { titulo: string }) => s.titulo);
    expect(titulos).toEqual([
      'Sugerencia cinco',
      'Sugerencia cuatro',
      'Sugerencia tres',
      'Sugerencia dos',
      'Sugerencia uno',
    ]);
    expect(tercera.nextCursor).toBeNull();
  });

  it('un cursor inventado es un 400, no un fallo de la base', async () => {
    const respuesta = await contexto.app.request('/api/v1/sugerencias?cursor=inventado', {
      headers: conClave(CLAVE_AURORA),
    });
    expect(respuesta.status).toBe(400);
  });

  it('el log no escribe la clave', async () => {
    await contexto.app.request('/api/v1/sugerencias', { headers: conClave(CLAVE_AURORA) });
    const salida = contexto.lineas.join('');
    expect(salida).toContain('[oculto]');
    expect(salida).not.toContain(SECRETO_AURORA);
  });

  it('manda cabeceras de seguridad y no abre CORS a otros orígenes', async () => {
    const respuesta = await contexto.app.request('/api/v1/salud', { headers: { origin: 'https://otra.example' } });
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('x-content-type-options')).toBe('nosniff');
    expect(respuesta.headers.get('access-control-allow-origin')).toBeNull();
  });
});
