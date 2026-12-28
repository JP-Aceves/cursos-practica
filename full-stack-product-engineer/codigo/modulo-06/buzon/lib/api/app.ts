import { Hono, type Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { secureHeaders } from 'hono/secure-headers';
import { zValidator } from '@hono/zod-validator';
import type { Logger } from 'pino';
import * as z from 'zod';
import { CrearSugerenciaApi, ParametrosListado } from '../../shared/api.ts';
import type { DatosSugerenciaCreada, Motivo } from '../inngest/eventos.ts';
import type { AlmacenApi } from './almacen.ts';
import { analizarClave, coincide } from './claves.ts';
import { codificarCursor, decodificarCursor } from './cursor.ts';
import { problema, type Detalle } from './problemas.ts';

export type Dependencias = {
  almacen: AlmacenApi;
  log: Logger;
  // Trabajo corto que no hace falta para responder: se lanza y la plataforma lo deja acabar.
  despuesDeResponder: (tarea: Promise<unknown>) => void;
  // Avisa de que hay una sugerencia por clasificar: la hace otro, en segundo plano.
  publicar: (datos: DatosSugerenciaCreada, motivo?: Motivo) => Promise<void>;
};
type Entorno = { Variables: { equipoId: string } };

// Un fallo de Zod pasa a la forma estable de la API: un puntero y un texto por campo.
function detalles(error: { issues: z.core.$ZodIssue[] }): Detalle[] {
  return error.issues.map((caso) => ({ pointer: '#/' + caso.path.join('/'), detail: caso.message }));
}

// Lo mismo para el cuerpo y para la query: 422, con la lista de campos que fallan.
function alFallar(resultado: { success: boolean; error?: { issues: z.core.$ZodIssue[] } }, c: Context) {
  if (!resultado.success && resultado.error) {
    return problema(c, 422, 'validacion', 'Los datos no cumplen el contrato', {
      errors: detalles(resultado.error),
    });
  }
}

export function crearApi({ almacen, log, despuesDeResponder, publicar }: Dependencias) {
  const app = new Hono<Entorno>().basePath('/api/v1');

  app.use(secureHeaders());

  // El log de cada petición: las cabeceras viajan, y `redact` oculta la que lleva la clave.
  app.use(async (c, next) => {
    const inicio = performance.now();
    await next();
    log.info({
      metodo: c.req.method,
      ruta: c.req.path,
      estado: c.res.status,
      ms: Math.round(performance.now() - inicio),
      cabeceras: Object.fromEntries(c.req.raw.headers),
    });
  });

  app.get('/salud', (c) => c.json({ estado: 'ok' }));

  // Desde aquí, todo pide clave. El mismo 401 para una clave mal formada, desconocida,
  // revocada o con el secreto equivocado: quien llama no aprende cuál de las cuatro fue.
  const autenticar = createMiddleware<Entorno>(async (c, next) => {
    const [esquema, token] = (c.req.header('authorization') ?? '').split(' ');
    const partes = esquema === 'Bearer' && token ? analizarClave(token) : null;
    const fila = partes ? await almacen.buscarClave(partes.prefijo) : null;
    if (!partes || !fila || fila.revocada || !coincide(partes.secreto, fila.hash)) {
      return problema(c, 401, 'no-autenticado', 'Hace falta una clave de API válida', {
        headers: { 'www-authenticate': 'Bearer' },
      });
    }
    c.set('equipoId', fila.equipoId);
    // Anotar cuándo se usó la clave no retrasa la respuesta.
    despuesDeResponder(almacen.marcarUso(fila.id).catch((error: unknown) => log.error({ err: error }, 'marcarUso')));
    await next();
  });
  app.use(autenticar);

  app.get('/sugerencias', zValidator('query', ParametrosListado, alFallar), async (c) => {
    const { limit, cursor } = c.req.valid('query');
    const despuesDe = cursor === undefined ? null : decodificarCursor(cursor);
    if (cursor !== undefined && despuesDe === null) {
      return problema(c, 400, 'cursor-no-valido', 'El cursor no es válido');
    }
    const pagina = await almacen.listar(c.get('equipoId'), { limit, despuesDe });
    return c.json({
      items: pagina.items,
      nextCursor: pagina.siguiente === null ? null : codificarCursor(pagina.siguiente),
    });
  });

  app.get('/sugerencias/:id', async (c) => {
    const id = z.uuid().safeParse(c.req.param('id'));
    const una = id.success ? await almacen.obtener(c.get('equipoId'), id.data) : null;
    return una === null ? problema(c, 404, 'no-encontrado', 'No existe esa sugerencia') : c.json(una);
  });

  app.post('/sugerencias', zValidator('json', CrearSugerenciaApi, alFallar), async (c) => {
    const datos = c.req.valid('json');
    const creada = await almacen.crear(c.get('equipoId'), datos);
    if (creada === 'duplicada') {
      return problema(c, 409, 'sugerencia-duplicada', 'Ya existe una sugerencia con ese título');
    }
    // La sugerencia ya existe: si el aviso falla, se responde 201 y se registra. Quien llama
    // puede pedir la clasificación otra vez con POST /sugerencias/{id}/clasificacion.
    await publicar({ sugerenciaId: creada.id, equipoId: c.get('equipoId') }).catch((error: unknown) =>
      log.error({ err: error, sugerenciaId: creada.id }, 'no se pudo publicar sugerencia/creada'),
    );
    return c.json(creada, 201, { location: `/api/v1/sugerencias/${creada.id}` });
  });

  // 202: la petición se aceptó y el trabajo queda en cola. El resultado se lee después con GET.
  app.post('/sugerencias/:id/clasificacion', async (c) => {
    const id = z.uuid().safeParse(c.req.param('id'));
    const una = id.success ? await almacen.obtener(c.get('equipoId'), id.data) : null;
    if (una === null) return problema(c, 404, 'no-encontrado', 'No existe esa sugerencia');
    await publicar({ sugerenciaId: una.id, equipoId: c.get('equipoId') }, 'peticion');
    return c.json({ estado: 'en-cola' }, 202, { location: `/api/v1/sugerencias/${una.id}` });
  });

  app.notFound((c) => problema(c, 404, 'no-encontrado', 'No existe esa ruta'));

  app.onError((error, c) => {
    if (error instanceof HTTPException && error.status < 500) {
      const tipo = error.status === 400 ? 'peticion-mal-formada' : 'error-de-peticion';
      return problema(c, error.status as 400, tipo, 'La petición no se puede leer');
    }
    log.error({ err: error, ruta: c.req.path }, 'error no controlado');
    return problema(c, 500, 'error-interno', 'Error interno');
  });

  return app;
}
