import { Router } from 'express';
import { z } from 'zod';
import { buscarCompra, comprarEntradas } from './compra.ts';
import { problemas } from './errores.ts';
import { NuevaCompra } from './esquemas.ts';
import { leerClave } from './idempotencia.ts';
import { validar } from './validar.ts';

export const rutasCompras = Router();

rutasCompras.post('/', async (req, res) => {
  const clave = leerClave(req.get('Idempotency-Key'));
  const { compra, repetida } = await comprarEntradas(validar(NuevaCompra, req.body), clave);
  if (repetida) res.set('Idempotent-Replayed', 'true');
  res.status(201).location(`/compras/${compra.id}`).json(compra);
});

rutasCompras.get('/:id', async (req, res) => {
  // Un texto que no es UUID haría fallar a PostgreSQL con 22P02: se descarta antes.
  if (!z.uuid().safeParse(req.params.id).success) throw problemas.noEncontrado('No existe esa compra');
  const compra = await buscarCompra(req.params.id);
  if (!compra) throw problemas.noEncontrado('No existe esa compra');
  res.json(compra);
});
