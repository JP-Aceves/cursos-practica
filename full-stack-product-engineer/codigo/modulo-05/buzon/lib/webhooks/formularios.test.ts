import { Webhook } from 'standardwebhooks';
import { describe, expect, it } from 'vitest';
import type { DatosSugerenciaCreada } from '../inngest/eventos.ts';
import { recibirFormulario, type RegistrarEvento, type Registro } from './formularios.ts';

const SECRETO = 'whsec_' + Buffer.from('secreto-de-prueba-de-32-bytes!!!').toString('base64');
const EQUIPO = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

// Una «base» en memoria con la misma regla: un evento se cuenta una sola vez.
function registradorEnMemoria() {
  const vistos = new Map<string, string>();
  const creados: Registro[] = [];
  const publicados: DatosSugerenciaCreada[] = [];
  const registrar: RegistrarEvento = async (registro) => {
    const previa = vistos.get(registro.eventoId);
    if (previa !== undefined) return { resultado: 'repetido', sugerenciaId: previa };
    const id = crypto.randomUUID();
    vistos.set(registro.eventoId, id);
    creados.push(registro);
    return { resultado: 'creado', sugerenciaId: id };
  };
  const publicar = async (datos: DatosSugerenciaCreada) => void publicados.push(datos);
  return { registrar, publicar, creados, publicados };
}

function peticion(cuerpo: string, id = 'msg_1', ahora = new Date()) {
  const firma = new Webhook(SECRETO).sign(id, ahora, cuerpo);
  return new Request('http://localhost/api/webhooks/formularios', {
    method: 'POST',
    body: cuerpo,
    headers: {
      'content-type': 'application/json',
      'webhook-id': id,
      'webhook-timestamp': String(Math.floor(ahora.getTime() / 1000)),
      'webhook-signature': firma,
    },
  });
}

const evento = JSON.stringify({
  type: 'formulario.enviado',
  data: { equipo: EQUIPO, titulo: 'Un modo oscuro, por favor', etiquetas: ['interfaz'] },
});

describe('webhook de formularios', () => {
  it('crea una vez aunque el mismo evento llegue dos veces', async () => {
    const { registrar, publicar, creados } = registradorEnMemoria();
    const primera = await recibirFormulario(peticion(evento), { secreto: SECRETO, registrar, publicar });
    const segunda = await recibirFormulario(peticion(evento), { secreto: SECRETO, registrar, publicar });
    expect(primera.status).toBe(200);
    expect(await primera.json()).toEqual({ resultado: 'creado' });
    expect(segunda.status).toBe(200);
    expect(await segunda.json()).toEqual({ resultado: 'repetido' });
    expect(creados).toHaveLength(1);
  });

  it('publica el aviso también en el repetido, con la misma sugerencia', async () => {
    const { registrar, publicar, publicados } = registradorEnMemoria();
    await recibirFormulario(peticion(evento), { secreto: SECRETO, registrar, publicar });
    await recibirFormulario(peticion(evento), { secreto: SECRETO, registrar, publicar });
    expect(publicados).toHaveLength(2);
    expect(publicados[0]).toEqual(publicados[1]);
  });

  it('401 con la firma de otro secreto y no toca la base', async () => {
    const { registrar, publicar, creados } = registradorEnMemoria();
    const otro = 'whsec_' + Buffer.from('otro-secreto-de-prueba-32-bytes!').toString('base64');
    const respuesta = await recibirFormulario(peticion(evento), { secreto: otro, registrar, publicar });
    expect(respuesta.status).toBe(401);
    expect(creados).toHaveLength(0);
  });

  it('401 con una marca de tiempo de hace diez minutos', async () => {
    const { registrar, publicar } = registradorEnMemoria();
    const vieja = peticion(evento, 'msg_2', new Date(Date.now() - 10 * 60 * 1000));
    expect((await recibirFormulario(vieja, { secreto: SECRETO, registrar, publicar })).status).toBe(401);
  });

  it('un tipo que no conoce se acepta y se ignora; datos inválidos son 422', async () => {
    const { registrar, publicar, creados } = registradorEnMemoria();
    const otroTipo = JSON.stringify({ type: 'formulario.borrado', data: {} });
    const ignorado = await recibirFormulario(peticion(otroTipo, 'msg_3'), { secreto: SECRETO, registrar, publicar });
    expect(ignorado.status).toBe(200);
    const roto = JSON.stringify({ type: 'formulario.enviado', data: { equipo: 'no-es-uuid', titulo: 'x', etiquetas: [] } });
    const invalido = await recibirFormulario(peticion(roto, 'msg_4'), { secreto: SECRETO, registrar, publicar });
    expect(invalido.status).toBe(422);
    expect(creados).toHaveLength(0);
  });

  it('si la base falla, el error sube y no se responde 2xx', async () => {
    const registrar: RegistrarEvento = async () => {
      throw new Error('base caída');
    };
    const publicar = async () => {};
    await expect(recibirFormulario(peticion(evento), { secreto: SECRETO, registrar, publicar })).rejects.toThrow('base caída');
  });
});
