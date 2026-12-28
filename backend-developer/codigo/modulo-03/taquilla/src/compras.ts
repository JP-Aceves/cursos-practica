import { Router } from 'express';
import { buscarCompra, comprarEntradas } from './almacen.ts';
import { problemas } from './errores.ts';
import { NuevaCompra } from './esquemas.ts';
import { idempotencia } from './idempotencia.ts';
import { validar } from './validar.ts';

export const rutasCompras = Router();

rutasCompras.post('/', idempotencia, async (req, res) => {
  const compra = await comprarEntradas(validar(NuevaCompra, req.body));
  res.status(201).location(`/compras/${compra.id}`).json(compra);
});

rutasCompras.get('/:id', async (req, res) => {
  const compra = await buscarCompra(req.params.id);
  if (!compra) throw problemas.noEncontrado('No existe esa compra');
  res.json(compra);
});
