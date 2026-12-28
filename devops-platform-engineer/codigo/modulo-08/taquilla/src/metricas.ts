import type { Express, Request, RequestHandler, Response } from 'express';

// Métricas en el formato de texto de Prometheus, escritas a mano para que se vea qué hay detrás:
//   http_requests_total{method,route,code}            counter
//   http_request_duration_seconds{method,route}       histograma clásico (_bucket, _sum, _count)
//   http_requests_in_flight                           gauge
// La etiqueta route es la plantilla de la ruta (/eventos/:id), nunca la URL: pocas rutas, millones de URL.
// No cuenta /health ni /metrics: son sondas, no tráfico de negocio.
const LIMITES = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5];
const SONDAS = new Set(['/health', '/metrics']);

type Histograma = { cubetas: number[]; suma: number; cuenta: number };
const respuestas = new Map<string, number>();
const duraciones = new Map<string, Histograma>();
let enCurso = 0;

// Cada montaje anota su base: al salir por el manejador de errores, Express deja req.baseUrl vacío.
export const baseDe = (base: string): RequestHandler => (_req, res, next) => {
  res.locals.base = base;
  next();
};

function rutaDe(req: Request, res: Response): string {
  const ruta = `${res.locals.base ?? ''}${req.route?.path ?? ''}`;
  if (!ruta) return 'sin_ruta';
  return ruta.length > 1 ? ruta.replace(/\/$/, '') : ruta; // /eventos/ y /eventos son la misma ruta
}

const etiquetas = (o: Record<string, string>) =>
  Object.entries(o).map(([k, v]) => `${k}="${v}"`).join(',');

export function medir(app: Express): void {
  // FALLO_5XX: probabilidad (0 a 1) de responder 503. RETRASO_MS: espera añadida a cada petición.
  // Solo existen para simular una versión defectuosa en el laboratorio; en producción valen 0.
  const fallo = Number(process.env.FALLO_5XX ?? 0);
  const retraso = Number(process.env.RETRASO_MS ?? 0);

  app.use((req, res, next) => {
    if (SONDAS.has(req.path)) return next();
    const inicio = process.hrtime.bigint();
    enCurso += 1;
    res.on('finish', () => {
      enCurso -= 1;
      const segundos = Number(process.hrtime.bigint() - inicio) / 1e9;
      const ruta = rutaDe(req, res);
      const claveTotal = etiquetas({ method: req.method, route: ruta, code: String(res.statusCode) });
      respuestas.set(claveTotal, (respuestas.get(claveTotal) ?? 0) + 1);
      const claveDur = etiquetas({ method: req.method, route: ruta });
      const h = duraciones.get(claveDur) ?? { cubetas: LIMITES.map(() => 0), suma: 0, cuenta: 0 };
      LIMITES.forEach((le, i) => {
        if (segundos <= le) h.cubetas[i] += 1;
      });
      h.suma += segundos;
      h.cuenta += 1;
      duraciones.set(claveDur, h);
    });
    const seguir = () => {
      if (fallo > 0 && Math.random() < fallo) {
        res.status(503).json({ tipo: 'fallo-simulado', titulo: 'Fallo simulado' });
        return;
      }
      next();
    };
    if (retraso > 0) setTimeout(seguir, retraso);
    else seguir();
  });

  app.get('/metrics', (_req, res) => {
    const l: string[] = [];
    l.push('# HELP http_requests_total Peticiones atendidas.', '# TYPE http_requests_total counter');
    for (const [k, n] of respuestas) l.push(`http_requests_total{${k}} ${n}`);
    l.push(
      '# HELP http_request_duration_seconds Duración de la petición en segundos.',
      '# TYPE http_request_duration_seconds histogram',
    );
    for (const [k, h] of duraciones) {
      LIMITES.forEach((le, i) => l.push(`http_request_duration_seconds_bucket{${k},le="${le}"} ${h.cubetas[i]}`));
      l.push(`http_request_duration_seconds_bucket{${k},le="+Inf"} ${h.cuenta}`);
      l.push(`http_request_duration_seconds_sum{${k}} ${h.suma}`);
      l.push(`http_request_duration_seconds_count{${k}} ${h.cuenta}`);
    }
    l.push('# HELP http_requests_in_flight Peticiones en curso.', '# TYPE http_requests_in_flight gauge');
    l.push(`http_requests_in_flight ${enCurso}`);
    res.type('text/plain; version=0.0.4').send(`${l.join('\n')}\n`);
  });
}
