import nock from 'nock';
import { describe, expect, it } from 'vitest';
import { transporteHttp } from '../src/correo-http.ts';

const correo = {
  para: 'ana@example.com',
  asunto: 'Entradas para Concierto',
  cuerpo: '2 entrada(s). Total: 20.00 euros.',
};
const SERVICIO = 'https://correo.example';
const enviar = transporteHttp(`${SERVICIO}/enviar`, 'token-de-prueba', 200);

// soporte/entorno.ts ya cerró la red con nock.disableNetConnect():
// lo que no se simule, falla.
describe('transporteHttp', () => {
  it('envía el correo con su token y da por bueno un 202', async () => {
    const cabeceras = { authorization: 'Bearer token-de-prueba' };
    const servicio = nock(SERVICIO, { reqheaders: cabeceras })
      .post('/enviar', correo)
      .reply(202, { id: 'abc' });
    await expect(enviar(correo)).resolves.toBeUndefined();
    // la petición salió de verdad, con ese cuerpo y esa cabecera
    expect(servicio.isDone()).toBe(true);
  });

  it('un 500 del servicio hace fallar el envío', async () => {
    nock(SERVICIO).post('/enviar').reply(500);
    await expect(enviar(correo)).rejects.toThrow('respondió 500');
  });

  it('un fallo de red hace fallar el envío', async () => {
    nock(SERVICIO).post('/enviar').replyWithError('conexión rota');
    await expect(enviar(correo)).rejects.toThrow();
  });

  it('un servicio más lento que el plazo hace fallar el envío', async () => {
    nock(SERVICIO).post('/enviar').delay(500).reply(202);
    await expect(enviar(correo)).rejects.toThrow(/timeout|aborted/i);
  });

  it('una petición que nadie simuló no sale a la red', async () => {
    const aOtroSitio = transporteHttp('https://otro.example/enviar', 'x');
    await expect(aOtroSitio(correo)).rejects.toThrow();
    expect(nock.isDone()).toBe(true); // y no queda ninguna simulación sin usar
  });
});
