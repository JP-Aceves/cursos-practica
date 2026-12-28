import { Router } from 'express';
import {
  borrarEvento,
  buscarEvento,
  crearEvento,
  eventos,
  reemplazarEvento,
} from './almacen.ts';
import { problemas } from './errores.ts';
import { DatosDeEvento } from './esquemas.ts';
import { validar } from './validar.ts';

export const rutasEventos = Router();

function leerId(texto: string): number {
  const id = Number(texto);
  if (!Number.isInteger(id) || id < 1) {
    throw problemas.noEncontrado('No existe ese evento');
  }
  return id;
}

rutasEventos.get('/', (_req, res) => {
  res.json({ items: eventos });
});

rutasEventos.get('/:id', async (req, res) => {
  const evento = await buscarEvento(leerId(req.params.id));
  if (!evento) throw problemas.noEncontrado('No existe ese evento');
  res.json(evento);
});

rutasEventos.post('/', async (req, res) => {
  const datos = validar(DatosDeEvento, req.body);
  const evento = await crearEvento(datos);
  res.status(201).location(`/eventos/${evento.id}`).json(evento);
});

rutasEventos.put('/:id', async (req, res) => {
  const datos = validar(DatosDeEvento, req.body);
  res.json(await reemplazarEvento(leerId(req.params.id), datos));
});

rutasEventos.delete('/:id', async (req, res) => {
  await borrarEvento(leerId(req.params.id));
  res.status(204).end();
});
