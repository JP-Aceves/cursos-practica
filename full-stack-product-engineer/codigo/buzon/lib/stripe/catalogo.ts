import 'server-only';
import * as z from 'zod';
import { entornoServidor } from '../../shared/env.ts';
import { clienteStripe } from './cliente.ts';

// De un Price solo se lee lo que se enseña: el importe va en céntimos enteros (`unit_amount`).
const PrecioVisible = z.object({
  unit_amount: z.number().int().nonnegative(),
  currency: z.literal('eur'),
  recurring: z.object({ interval: z.enum(['month', 'year']) }),
});

// Quien la llame debe haber esperado antes a una petición real (`connection()`): el SDK usa la hora.
export async function precioDelCatalogo() {
  const precio = PrecioVisible.parse(await clienteStripe().prices.retrieve(entornoServidor().STRIPE_PRICE_PRO));
  return { importe: precio.unit_amount, intervalo: precio.recurring.interval };
}
