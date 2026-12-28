import { Router } from 'express';
import { ErrorHttp } from './errores.ts';
import { Interruptor, InterruptorAbierto, Presupuesto, SinPresupuesto, pedir } from './externo.ts';

const URL_EXTERNO = process.env.EXTERNO_URL ?? 'http://externo:4000';
// Un presupuesto y un interruptor por proceso, no por petición: así limitan de verdad
const presupuesto = new Presupuesto(10, 1);
const interruptor = new Interruptor(5, 5_000);
const USAR_INTERRUPTOR = process.env.EXTERNO_INTERRUPTOR !== '0';

export const rutasExterno = Router();

rutasExterno.get('/cotizacion', async (_req, res) => {
  try {
    const { res: r, intentos } = await pedir(`${URL_EXTERNO}/cotizar`, {
      reintentos: 3,
      timeoutMs: 300,
      presupuesto,
      interruptor: USAR_INTERRUPTOR ? interruptor : undefined,
    });
    res.set('X-Intentos', String(intentos));
    if (!r.ok) throw new ErrorHttp({ status: 502, tipo: 'externo-fallo', titulo: 'El servicio externo ha fallado', extra: { intentos } });
    res.json({ ...(await r.json() as object), intentos, interruptor: interruptor.estado });
  } catch (err) {
    if (err instanceof InterruptorAbierto || err instanceof SinPresupuesto) {
      res.set('Retry-After', '5');
      throw new ErrorHttp({ status: 503, tipo: 'externo-no-disponible', titulo: 'El servicio externo no está disponible', detalle: err.message, extra: { interruptor: interruptor.estado } });
    }
    // fetch con AbortSignal.timeout rechaza con TimeoutError; una red caída, con TypeError
    if (err instanceof Error && err.name === 'TimeoutError') {
      throw new ErrorHttp({ status: 504, tipo: 'externo-timeout', titulo: 'El servicio externo ha tardado demasiado' });
    }
    if (err instanceof TypeError) {
      throw new ErrorHttp({ status: 502, tipo: 'externo-fallo', titulo: 'No se pudo hablar con el servicio externo' });
    }
    throw err;
  }
});
