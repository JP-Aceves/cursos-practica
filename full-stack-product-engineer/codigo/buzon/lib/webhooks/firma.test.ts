import { createHmac } from 'node:crypto';
import { Webhook } from 'standardwebhooks';
import { describe, expect, it } from 'vitest';
import { firmaValida, firmaValidaConPaquete, type Verificador } from './firma.ts';

const SECRETO = 'whsec_' + Buffer.from('secreto-de-prueba-de-32-bytes!!!').toString('base64');
const OTRO = 'whsec_' + Buffer.from('otro-secreto-de-prueba-32-bytes!').toString('base64');
const codificar = (texto: string) => new TextEncoder().encode(texto);

function firmar(cuerpo: string, secreto = SECRETO, id = 'msg_1', ahora = Date.now()) {
  const marca = Math.floor(ahora / 1000);
  const clave = Buffer.from(secreto.slice(6), 'base64');
  const firma = createHmac('sha256', clave).update(`${id}.${marca}.${cuerpo}`).digest('base64');
  return { id, marca: String(marca), firma: `v1,${firma}` };
}

function cabecerasDe(datos: { id: string; marca: string; firma: string }) {
  return new Headers({ 'webhook-id': datos.id, 'webhook-timestamp': datos.marca, 'webhook-signature': datos.firma });
}

describe.each<[string, Verificador]>([
  ['a mano', firmaValida],
  ['con el paquete', firmaValidaConPaquete],
])('verificador %s', (_nombre, verificar) => {
  const cuerpo = '{"type": "formulario.enviado", "data": {"titulo": "Café en la oficina"}}';

  it('acepta una firma válida', () => {
    expect(verificar(codificar(cuerpo), cabecerasDe(firmar(cuerpo)), SECRETO)).toBe(true);
  });

  it('rechaza un cuerpo alterado, aunque sea un espacio', () => {
    const alterado = cuerpo.replace('"type": ', '"type":');
    expect(verificar(codificar(alterado), cabecerasDe(firmar(cuerpo)), SECRETO)).toBe(false);
  });

  it('rechaza el cuerpo que sale de parsear y volver a serializar', () => {
    const reserializado = JSON.stringify(JSON.parse(cuerpo));
    expect(reserializado).not.toBe(cuerpo);
    expect(verificar(codificar(reserializado), cabecerasDe(firmar(cuerpo)), SECRETO)).toBe(false);
  });

  it('rechaza una marca de tiempo antigua, aunque la firma sea correcta', () => {
    const haceDiezMinutos = Date.now() - 10 * 60 * 1000;
    expect(verificar(codificar(cuerpo), cabecerasDe(firmar(cuerpo, SECRETO, 'msg_1', haceDiezMinutos)), SECRETO)).toBe(
      false,
    );
  });

  it('acepta si una de las dos firmas es la buena (rotación del secreto)', () => {
    const buena = firmar(cuerpo);
    const vieja = firmar(cuerpo, OTRO);
    const dos = { ...buena, firma: `${vieja.firma} ${buena.firma}` };
    expect(verificar(codificar(cuerpo), cabecerasDe(dos), SECRETO)).toBe(true);
    expect(verificar(codificar(cuerpo), cabecerasDe(dos), OTRO)).toBe(true);
  });

  it('rechaza una firma de otro secreto y las cabeceras que faltan', () => {
    expect(verificar(codificar(cuerpo), cabecerasDe(firmar(cuerpo, OTRO)), SECRETO)).toBe(false);
    expect(verificar(codificar(cuerpo), new Headers(), SECRETO)).toBe(false);
  });
});

describe('a mano y paquete firman igual', () => {
  it('el paquete firma lo que el verificador a mano acepta', () => {
    const cuerpo = '{"hola":"mundo"}';
    const ahora = new Date();
    const firma = new Webhook(SECRETO).sign('msg_9', ahora, cuerpo);
    const cabeceras = cabecerasDe({ id: 'msg_9', marca: String(Math.floor(ahora.getTime() / 1000)), firma });
    expect(firmaValida(codificar(cuerpo), cabeceras, SECRETO)).toBe(true);
  });
});
