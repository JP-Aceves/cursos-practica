import { afterEach, describe, expect, it, vi } from 'vitest';
import { transporteDeRegistro } from '../src/correo.ts';

const correo = { para: 'ana@example.com', asunto: 'Entradas para Concierto', cuerpo: 'Dos entradas' };

afterEach(() => vi.unstubAllEnvs());

describe('transporteDeRegistro', () => {
  it('escribe una línea JSON en el log con el destinatario y el asunto, pero no el cuerpo', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {}); // un espía que además calla la salida
    await transporteDeRegistro(correo);
    expect(log).toHaveBeenCalledTimes(1);
    const linea = JSON.parse(log.mock.calls[0]![0] as string);
    // El destinatario es un dato personal: sale en el log, y por eso el test lo fija
    expect(linea).toMatchObject({ msg: 'correo_enviado', para: 'ana@example.com', asunto: 'Entradas para Concierto' });
    expect(linea).not.toHaveProperty('cuerpo');
  });

  it('con CORREO_FALLA=1 el envío falla siempre, y con 0 nunca', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(Math, 'random').mockReturnValue(0.99); // un stub: el azar ya no es azar
    vi.stubEnv('CORREO_FALLA', '1');
    await expect(transporteDeRegistro(correo)).rejects.toThrow('no contesta');
    vi.stubEnv('CORREO_FALLA', '0');
    await expect(transporteDeRegistro(correo)).resolves.toBeUndefined();
  });
});
