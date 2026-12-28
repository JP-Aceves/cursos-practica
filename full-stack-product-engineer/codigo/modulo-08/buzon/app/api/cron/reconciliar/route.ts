import { esLlamadaDeCron, pedirReconciliacion } from '@/lib/cron';
import { log } from '@/lib/log';

export async function GET(request: Request) {
  if (!esLlamadaDeCron(request.headers.get('authorization'), process.env.CRON_SECRET)) {
    return new Response('No autorizado', { status: 401 });
  }
  const ids = await pedirReconciliacion();
  log('info', 'cron_reconciliacion_pedida', { ids });
  return Response.json({ publicado: ids });
}
