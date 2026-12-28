// Tres métricas: tráfico (contador), latencia (histograma) y, con las peticiones en curso, saturación.
// Los errores salen del contador, por el código de estado.
import { metrics } from '@opentelemetry/api';
import type { Request, RequestHandler, Response } from 'express';

const LIMITES = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5];
const medidor = metrics.getMeter('taquilla');
const peticiones = medidor.createCounter('taquilla.peticiones', {
  unit: '{peticion}',
});
const duracion = medidor.createHistogram('taquilla.peticion.duracion', {
  unit: 's',
  advice: { explicitBucketBoundaries: LIMITES },
});
const enCurso = medidor.createUpDownCounter('taquilla.peticiones.en_curso', {
  unit: '{peticion}',
});

// METRICAS_ETIQUETA_URL=1 reproduce el error: una serie por cada URL
const URL_COMPLETA = process.env.METRICAS_ETIQUETA_URL === '1';

// Express deja req.baseUrl en '' al salir por el manejador de errores:
// cada montaje anota su base y la etiqueta sale de ahí.
export const baseDe = (base: string): RequestHandler => (_req, res, next) => {
  res.locals.base = base;
  next();
};

function rutaDe(req: Request, res: Response): string {
  if (URL_COMPLETA) return req.originalUrl;
  // /eventos/:id, no /eventos/17: pocas rutas y millones de URL
  const ruta = `${res.locals.base ?? ''}${req.route?.path ?? ''}`;
  return ruta || 'sin_ruta';
}

export const medirPeticiones: RequestHandler = (req, res, next) => {
  const inicio = process.hrtime.bigint();
  enCurso.add(1);
  res.on('finish', () => {
    enCurso.add(-1);
    const etiquetas = {
      method: req.method,
      route: rutaDe(req, res),
      status: String(res.statusCode),
    };
    peticiones.add(1, etiquetas);
    const segundos = Number(process.hrtime.bigint() - inicio) / 1e9;
    duracion.record(segundos, etiquetas);
  });
  next();
};
