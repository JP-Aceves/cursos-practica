import { z } from 'zod';

const Tolerante = z.object({ nombre: z.string() });
const Estricto = z.strictObject({ nombre: z.string() });
const entrada = { nombre: 'Jazz', descuento: 10 };

console.log('z.object       :', Tolerante.safeParse(entrada));
const rechazado = Estricto.safeParse(entrada);
console.log('z.strictObject :', rechazado.success);
if (!rechazado.success) console.log(rechazado.error.issues);

const Evento = z.object({ aforo: z.int().min(1), estado: z.enum(['publicado', 'cancelado']) });
type Evento = z.infer<typeof Evento>;
const tipado: Evento = { aforo: 10, estado: 'publicado' };
console.log(tipado);
const malo = Evento.safeParse({ aforo: 0, estado: 'borrador' });
if (!malo.success) console.log(z.treeifyError(malo.error));
