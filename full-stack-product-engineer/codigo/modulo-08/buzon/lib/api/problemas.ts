import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

const BASE = 'https://buzon.example/problemas/';

export type Detalle = { pointer: string; detail: string };

export function problema(
  c: Context,
  estado: ContentfulStatusCode,
  tipo: string,
  titulo: string,
  extra: { errors?: Detalle[]; headers?: Record<string, string> } = {},
) {
  const { headers, ...resto } = extra;
  return c.newResponse(
    JSON.stringify({ type: BASE + tipo, title: titulo, status: estado, instance: c.req.path, ...resto }),
    estado,
    { 'content-type': 'application/problem+json', ...headers },
  );
}
