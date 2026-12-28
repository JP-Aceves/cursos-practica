import { Router } from 'express';
import { publico, soloAdmin } from './auth/middleware.ts';
import { claveDeLista, invalidarLista, leerConCache } from './cache.ts';
import { borrarEvento, buscarEvento, crearEvento, listarEventos, reemplazarEvento } from './almacen.ts';
import { crearCursor, leerCursor } from './cursor.ts';
import { ErrorHttp, problemas } from './errores.ts';
import { coincideIfMatch, etagDe } from './etag.ts';
import { DatosDeEvento, ParametrosDeLista } from './esquemas.ts';
import { validar } from './validar.ts';

export const rutasEventos = Router();

function leerId(texto: string): number {
  const id = Number(texto);
  if (!Number.isInteger(id) || id < 1) throw problemas.noEncontrado('No existe ese evento');
  return id;
}

// Una copia de 30 s: `vendidas` puede ir hasta 30 s por detrás, y la compra siempre decide con la base.
const TTL_LISTA_S = 30;

rutasEventos.get('/', publico, async (req, res) => {
  const consulta = validar(ParametrosDeLista, req.query, 'consulta');
  const { limit, cursor, ...filtros } = consulta;
  const { json, origen } = await leerConCache(await claveDeLista(consulta), TTL_LISTA_S, async () => {
    const { items, hayMas } = await listarEventos(filtros, cursor === undefined ? undefined : leerCursor(cursor), limit);
    const ultimo = items.at(-1);
    return { items, nextCursor: hayMas && ultimo ? crearCursor(ultimo) : null };
  });
  res.set('X-Cache', origen).type('application/json').send(json);
});

// Con ETag puesto, Express contesta 304 solo si If-None-Match coincide.
rutasEventos.get<{ id: string }>('/:id', publico, async (req, res) => {
  const evento = await buscarEvento(leerId(req.params.id));
  if (!evento) throw problemas.noEncontrado('No existe ese evento');
  res.set('ETag', etagDe(evento)).json(evento);
});

rutasEventos.post('/', soloAdmin, async (req, res) => {
  const datos = validar(DatosDeEvento, req.body);
  const evento = await crearEvento(datos);
  await invalidarLista();
  res.status(201).location(`/eventos/${evento.id}`).set('ETag', etagDe(evento)).json(evento);
});

rutasEventos.put<{ id: string }>('/:id', soloAdmin, async (req, res) => {
  const id = leerId(req.params.id);
  const actual = await buscarEvento(id);
  if (!actual) throw problemas.noEncontrado('No existe ese evento');
  if (!coincideIfMatch(req.get('If-Match'), etagDe(actual))) {
    throw new ErrorHttp({ status: 412, tipo: 'version-obsoleta', titulo: 'El evento ha cambiado', detalle: 'Vuelve a leerlo y repite el cambio con su ETag nuevo' });
  }
  const evento = await reemplazarEvento(id, validar(DatosDeEvento, req.body));
  await invalidarLista();
  res.set('ETag', etagDe(evento)).json(evento);
});

rutasEventos.delete<{ id: string }>('/:id', soloAdmin, async (req, res) => {
  await borrarEvento(leerId(req.params.id));
  await invalidarLista();
  res.status(204).end();
});
