import type { Express } from 'express';

// Contador de respuestas por código, en el formato de texto de Prometheus.
// No cuenta /health ni /metrics: son sondas, no tráfico de negocio.
const respuestas = new Map<string, number>();
const SONDAS = new Set(['/health', '/metrics']);

export function medir(app: Express): void {
  // FALLO_5XX es la probabilidad (de 0 a 1) de responder 503. Solo existe para
  // simular una versión defectuosa en el laboratorio de despliegues; en producción vale 0.
  const fallo = Number(process.env.FALLO_5XX ?? 0);

  app.use((req, res, next) => {
    if (SONDAS.has(req.path)) return next();
    res.on('finish', () => {
      const codigo = String(res.statusCode);
      respuestas.set(codigo, (respuestas.get(codigo) ?? 0) + 1);
    });
    if (fallo > 0 && Math.random() < fallo) {
      res.status(503).json({ tipo: 'fallo-simulado', titulo: 'Fallo simulado' });
      return;
    }
    next();
  });

  app.get('/metrics', (_req, res) => {
    const lineas = ['# TYPE http_requests_total counter'];
    for (const [codigo, n] of respuestas) {
      lineas.push(`http_requests_total{code="${codigo}"} ${n}`);
    }
    res.type('text/plain; version=0.0.4').send(`${lineas.join('\n')}\n`);
  });
}
