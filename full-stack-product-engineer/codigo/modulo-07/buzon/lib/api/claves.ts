import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

// bz_<prefijo de 12>_<secreto de 43>: el prefijo localiza la fila, el secreto se comprueba.
const FORMA = /^bz_([A-Za-z0-9_-]{12})_([A-Za-z0-9_-]{43})$/;

export function huella(secreto: string): string {
  return createHash('sha256').update(secreto).digest('hex');
}

export function crearClave() {
  const prefijo = randomBytes(9).toString('base64url'); // 12 caracteres
  const secreto = randomBytes(32).toString('base64url'); // 43 caracteres, 256 bits
  return { clave: `bz_${prefijo}_${secreto}`, prefijo, hash: huella(secreto) };
}

export function analizarClave(texto: string): { prefijo: string; secreto: string } | null {
  const partes = FORMA.exec(texto);
  return partes ? { prefijo: partes[1]!, secreto: partes[2]! } : null;
}

// Los dos hashes miden 32 bytes, así que timingSafeEqual no lanza por longitud.
export function coincide(secreto: string, hashGuardado: string): boolean {
  const recibido = Buffer.from(huella(secreto), 'hex');
  const guardado = Buffer.from(hashGuardado, 'hex');
  return recibido.length === guardado.length && timingSafeEqual(recibido, guardado);
}
