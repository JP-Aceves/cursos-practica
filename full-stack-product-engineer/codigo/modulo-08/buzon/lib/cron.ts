import { timingSafeEqual } from 'node:crypto';
import { inngest, reconciliacionPedida } from './inngest/eventos.ts';

// Vercel envía `Authorization: Bearer <CRON_SECRET>`. Sin secreto configurado nadie pasa.
export function esLlamadaDeCron(cabecera: string | null, secreto: string | undefined): boolean {
  if (!secreto || !cabecera) return false;
  const esperado = Buffer.from(`Bearer ${secreto}`);
  const recibido = Buffer.from(cabecera);
  return recibido.length === esperado.length && timingSafeEqual(recibido, esperado);
}

// El cron no reconcilia: publica el evento y la función de Inngest del módulo 06 hace los lotes.
// El id lleva el día en UTC y es la clave de idempotencia de Inngest: si Vercel entrega el cron
// dos veces el mismo día, sale una sola reconciliación.
export async function pedirReconciliacion(ahora: Date = new Date()): Promise<string[]> {
  const id = `reconciliacion-${ahora.toISOString().slice(0, 10)}`;
  const { ids } = await inngest.send(reconciliacionPedida.create({}, { id }));
  return ids;
}
