import { Router } from 'express';
import {
  borrarEvento,
  buscarEvento,
  crearEvento,
  listarEventos,
  reemplazarEvento,
} from './almacen.ts';
import { crearCursor, leerCursor } from './cursor.ts';
import { problemas } from './errores.ts';
import { coincideIfMatch, etagDe } from './etag.ts';
import { DatosDeEvento, ParametrosDeLista } from './esquemas.ts';
import { validar } from './validar.ts';

export const rutasEventos = Router();

function leerId(texto: string): number {
  const id = Number(texto);
  if (!Number.isInteger(id) || id < 1) {
    throw problemas.noEncontrado('No existe ese evento');
  }
  return id;
}

rutasEventos.get('/', async (req, res) => {
  const parametros = validar(ParametrosDeLista, req.query, 'consulta');
  const { limit, cursor } = parametros;
  const despuesDe = cursor === undefined ? 0 : leerCursor(cursor);
  const { items, hayMas } = await listarEventos(despuesDe, limit);
  const ultimo = items.at(-1);
  const nextCursor = hayMas && ultimo ? crearCursor(ultimo.id) : null;
  res.json({ items, nextCursor });
});

// Con ETag puesto, Express contesta 304 solo si If-None-Match coincide.
rutasEventos.get('/:id', async (req, res) => {
  const evento = await buscarEvento(leerId(req.params.id));
  if (!evento) throw problemas.noEncontrado('No existe ese evento');
  res.set('ETag', etagDe(evento)).json(evento);
});

rutasEventos.post('/', async (req, res) => {
  const datos = validar(DatosDeEvento, req.body);
  const evento = await crearEvento(datos);
  res.status(201).location(`/eventos/${evento.id}`).json(evento);
});

rutasEventos.put('/:id', async (req, res) => {
  const id = leerId(req.params.id);
  const actual = await buscarEvento(id);
  if (!actual) throw problemas.noEncontrado('No existe ese evento');
  if (!coincideIfMatch(req.get('If-Match'), etagDe(actual))) {
    throw problemas.versionObsoleta();
  }
  const datos = validar(DatosDeEvento, req.body);
  const evento = await reemplazarEvento(id, datos);
  res.set('ETag', etagDe(evento)).json(evento);
});

rutasEventos.delete('/:id', async (req, res) => {
  await borrarEvento(leerId(req.params.id));
  res.status(204).end();
});
