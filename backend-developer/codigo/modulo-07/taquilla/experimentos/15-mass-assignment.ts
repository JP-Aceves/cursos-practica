import { z } from 'zod';

type Compra = { id: string; usuarioId: string; email: string; totalCentimos: number };
const compra = (): Compra => ({ id: 'c1', usuarioId: 'ana', email: 'ana@example.com', totalCentimos: 5000 });
const cuerpo = { email: 'otro@example.com', usuarioId: 'mallory', totalCentimos: 1 };

// Antes: se copia al objeto todo lo que llega.
const antes = Object.assign(compra(), cuerpo);
console.log('antes  ', antes);

// Después: el contrato solo admite el correo y rechaza el resto.
const CambioDeCompra = z.strictObject({ email: z.email() });
const r = CambioDeCompra.safeParse(cuerpo);
console.log('después', r.success ? r.data : r.error.issues.flatMap((i) => (i.code === 'unrecognized_keys' ? i.keys : [])));
