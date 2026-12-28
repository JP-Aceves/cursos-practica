import { esMetrica, guardar } from '@/lib/vitals';

export async function POST(peticion: Request) {
  const cuerpo: unknown = await peticion.json().catch(() => null);
  if (!esMetrica(cuerpo)) return new Response('métrica no válida', { status: 400 });
  guardar(cuerpo);
  return new Response(null, { status: 204 });
}
