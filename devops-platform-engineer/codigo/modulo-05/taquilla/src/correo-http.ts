// El transporte de correo por HTTP: un POST con el correo en JSON a un
// servicio de envío. Una respuesta que no sea 2xx, un fallo de red o pasar
// del plazo hacen fallar el envío, y BullMQ lo reintenta (el consumidor
// es idempotente: confirmacion.ts).
import type { Transporte } from './correo.ts';

export function transporteHttp(
  url: string,
  token: string,
  plazoMs = 5_000,
): Transporte {
  return async (correo) => {
    const respuesta = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(correo),
      signal: AbortSignal.timeout(plazoMs),
    });
    if (!respuesta.ok) {
      throw new Error(`el servicio de correo respondió ${respuesta.status}`);
    }
  };
}
