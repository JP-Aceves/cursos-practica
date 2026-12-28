import { randomUUID } from 'node:crypto';
import express from 'express';
import { pino } from 'pino';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';
import { rutasCompras } from './compras.ts';
import { manejadorDeErrores, rutaNoEncontrada } from './errores.ts';
import { rutasEventos } from './eventos.ts';

const ID_VALIDO = /^[A-Za-z0-9_-]{8,64}$/;

export function crearLogger(): Logger {
  return pino({
    level: process.env.LOG_LEVEL ?? 'info',
    redact: ['req.headers.authorization', 'req.headers.cookie'],
  });
}

export function crearApp(logger: Logger = crearLogger()) {
  const app = express();

  app.use(
    pinoHttp({
      logger,
      genReqId: (req, res) => {
        const entrante = req.headers['x-request-id'];
        const valido =
          typeof entrante === 'string' && ID_VALIDO.test(entrante);
        const id = valido ? entrante : randomUUID();
        res.setHeader('X-Request-Id', id);
        return id;
      },
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400) return 'warn';
        return 'info';
      },
      autoLogging: { ignore: (req) => req.url === '/health' },
    }),
  );
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ estado: 'ok' });
  });
  app.use('/eventos', rutasEventos);
  app.use('/compras', rutasCompras);

  app.use(rutaNoEncontrada);
  app.use(manejadorDeErrores);
  return app;
}
