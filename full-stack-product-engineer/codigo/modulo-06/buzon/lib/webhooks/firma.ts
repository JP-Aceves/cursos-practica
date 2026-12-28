import { createHmac, timingSafeEqual } from 'node:crypto';
import { Webhook } from 'standardwebhooks';

// El verificador a mano: tres cabeceras, un HMAC sobre `id.marca.cuerpo` y una comparación en
// tiempo constante. La especificación no fija la tolerancia de tiempo: el curso usa 5 minutos.
const TOLERANCIA_S = 300;

export type Verificador = (cuerpo: Uint8Array, cabeceras: Headers, secreto: string, ahora?: number) => boolean;

export const firmaValida: Verificador = (cuerpo, cabeceras, secreto, ahora = Date.now()) => {
  const id = cabeceras.get('webhook-id');
  const marca = cabeceras.get('webhook-timestamp');
  const firmas = cabeceras.get('webhook-signature');
  if (!id || !marca || !firmas) return false;

  const segundos = Number(marca);
  if (!Number.isInteger(segundos) || Math.abs(ahora / 1000 - segundos) > TOLERANCIA_S) return false;

  const clave = Buffer.from(secreto.replace(/^whsec_/, ''), 'base64');
  const esperada = createHmac('sha256', clave)
    .update(`${id}.${marca}.`)
    .update(cuerpo)
    .digest();

  // La cabecera puede llevar varias firmas separadas por espacios (rotación del secreto).
  return firmas.split(' ').some((par) => {
    const [version, base64] = par.split(',');
    if (version !== 'v1' || !base64) return false;
    const recibida = Buffer.from(base64, 'base64');
    return recibida.length === esperada.length && timingSafeEqual(recibida, esperada);
  });
};

// El mismo contrato con el paquete oficial: el que usa el Route Handler del Buzón.
export const firmaValidaConPaquete: Verificador = (cuerpo, cabeceras, secreto) => {
  try {
    new Webhook(secreto).verify(cuerpo, Object.fromEntries(cabeceras), { jsonParse: false });
    return true;
  } catch {
    return false;
  }
};
