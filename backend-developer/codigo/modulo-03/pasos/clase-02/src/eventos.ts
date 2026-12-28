import { Router } from 'express';
import { buscarEvento, eventos, nuevoId } from './almacen.ts';
import { ErrorHttp } from './errores.ts';

export const rutasEventos = Router();

rutasEventos.get('/', (_req, res) => {
  res.json({ items: eventos });
});

rutasEventos.get('/:id', async (req, res) => {
  const evento = await buscarEvento(Number(req.params.id));
  if (!evento) throw new ErrorHttp(404, 'No existe ese evento');
  res.json(evento);
});

// Provisional: no valida nada. La clase 03 lo cierra.
rutasEventos.post('/', (req, res) => {
  const { nombre, lugar, fecha, aforo, precioCentimos } = req.body;
  const evento = { id: nuevoId(), nombre, lugar, fecha, aforo, precioCentimos, estado: 'publicado' as const, vendidas: 0 };
  eventos.push(evento);
  res.status(201).location(`/eventos/${evento.id}`).json(evento);
});
