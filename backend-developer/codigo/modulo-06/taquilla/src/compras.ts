import { Router } from 'express';
import { z } from 'zod';
import { conSesion, usuarioDe } from './auth/middleware.ts';
import { encolarConfirmacion } from './colas.ts';
import { buscarCompra, cambiarEmailDeCompra, cancelarCompra, comprarEntradas, listarCompras } from './compra.ts';
import { problemas } from './errores.ts';
import { CambioDeCompra, NuevaCompra } from './esquemas.ts';
import { leerClave } from './idempotencia.ts';
import { validar } from './validar.ts';

export const rutasCompras = Router();

// Un texto que no es UUID haría fallar a PostgreSQL con 22P02: se descarta antes.
function leerId(texto: string): string {
  if (!z.uuid().safeParse(texto).success) throw problemas.noEncontrado('No existe esa compra');
  return texto;
}
// Ajena o inexistente se contestan igual: 404 no confirma que el identificador existe.
const noExiste = () => problemas.noEncontrado('No existe esa compra');

rutasCompras.post('/', conSesion, async (req, res) => {
  const clave = leerClave(req.get('Idempotency-Key'));
  const { compra, repetida } = await comprarEntradas(validar(NuevaCompra, req.body), clave, usuarioDe(res));
  // La compra ya está guardada: si no se puede encolar, se anota y la respuesta sigue siendo 201.
  // Se encola también en una repetición: el jobId evita el duplicado si el trabajo sigue en la cola.
  await encolarConfirmacion(compra.id).catch((err) => req.log.error({ err }, 'no se pudo encolar la confirmación'));
  if (repetida) res.set('Idempotent-Replayed', 'true');
  res.status(201).location(`/compras/${compra.id}`).json(compra);
});

rutasCompras.get('/', conSesion, async (_req, res) => {
  res.json({ items: await listarCompras(usuarioDe(res).id) });
});

rutasCompras.get<{ id: string }>('/:id', conSesion, async (req, res) => {
  const compra = await buscarCompra(leerId(req.params.id), usuarioDe(res).id);
  if (!compra) throw noExiste();
  res.json(compra);
});

rutasCompras.patch<{ id: string }>('/:id', conSesion, async (req, res) => {
  const { email } = validar(CambioDeCompra, req.body);
  const compra = await cambiarEmailDeCompra(leerId(req.params.id), usuarioDe(res).id, email);
  if (!compra) throw noExiste();
  res.json(compra);
});

rutasCompras.delete<{ id: string }>('/:id', conSesion, async (req, res) => {
  if (!(await cancelarCompra(leerId(req.params.id), usuarioDe(res).id))) throw noExiste();
  res.status(204).end();
});
