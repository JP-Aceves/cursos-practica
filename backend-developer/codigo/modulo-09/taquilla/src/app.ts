import { randomUUID } from 'node:crypto';
import { hostname } from 'node:os';
import { trace } from '@opentelemetry/api';
import cookieParser from 'cookie-parser';
import express from 'express';
import { pino } from 'pino';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';
import { limiteDeRegistro, limiteGeneral, limitesDeLogin } from './auth/limites.ts';
import { publico } from './auth/middleware.ts';
import { rutasAuth } from './auth/rutas.ts';
import { rutasCompras } from './compras.ts';
import { manejadorDeErrores, rutaNoEncontrada } from './errores.ts';
import { rutasEventos } from './eventos.ts';
import { rutasExterno } from './rutas-externo.ts';
import { limitadorDeCubo } from './limitador-cubo.ts';
import { baseDe, medirPeticiones } from './metricas.ts';
import { endurecer } from './seguridad.ts';

const ID_VALIDO = /^[A-Za-z0-9_-]{8,64}$/;

export function crearLogger(): Logger {
  return pino({
    level: process.env.LOG_LEVEL ?? 'info',
    // La cookie de sesión no puede quedar en el log: quien lo lea entraría como otro.
    redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
    // Cada línea lleva el trace_id de la petición que la escribió: del log se salta a la traza
    mixin: () => {
      const c = trace.getActiveSpan()?.spanContext();
      return c ? { trace_id: c.traceId, span_id: c.spanId } : {};
    },
  });
}

type Opciones = {
  logger?: Logger;
  limitesDeLogin?: Parameters<typeof limitesDeLogin>;
  limiteGeneral?: Parameters<typeof limiteGeneral>[0];
  limiteDeRegistro?: Parameters<typeof limiteDeRegistro>[0];
};

export function crearApp({ logger = crearLogger(), limitesDeLogin: limites = [], limiteGeneral: general, limiteDeRegistro: registro }: Opciones = {}) {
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
  endurecer(app); // después del registro de peticiones: también se anota lo que se rechaza
  app.use(medirPeticiones);
  app.use(express.json());
  app.use(cookieParser());

  // Qué réplica contesta. RETRASO_MS la hace lenta a propósito (ejercicio de balanceo)
  app.get('/quien', publico, async (_req, res) => {
    await new Promise((r) => setTimeout(r, Number(process.env.RETRASO_MS ?? 0)));
    res.json({ instancia: hostname(), pid: process.pid });
  });

  app.get('/health', publico, (_req, res) => {
    res.json({ estado: 'ok' });
  });
  app.use(limiteGeneral(general)); // después de /health: la sonda de salud no gasta límite
  app.use('/auth', baseDe('/auth'), rutasAuth(limitesDeLogin(...limites), [limiteDeRegistro(registro)]));
  app.use('/eventos', baseDe('/eventos'), limitadorDeCubo(), rutasEventos);
  app.use('/externo', baseDe('/externo'), rutasExterno);
  app.use('/compras', baseDe('/compras'), rutasCompras);

  app.use(rutaNoEncontrada);
  app.use(manejadorDeErrores);
  return app;
}
