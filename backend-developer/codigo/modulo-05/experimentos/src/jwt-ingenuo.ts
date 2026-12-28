import { createHmac, verify, type KeyObject } from 'node:crypto';

// Verificador MAL hecho, solo para el ejercicio: confía en el `alg` que trae el token.
const b64 = (s: string) => Buffer.from(s, 'base64url');

export function verificarIngenuo(token: string, clave: KeyObject) {
  const [cab, carga, firma] = token.split('.');
  const alg = JSON.parse(b64(cab!).toString()).alg as string;
  const datos = () => JSON.parse(b64(carga!).toString());
  if (alg === 'none') return datos(); // no comprueba nada
  if (alg === 'HS256') {
    // usa la clave pública, en PEM, como secreto HMAC
    const pem = clave.export({ type: 'spki', format: 'pem' }) as string;
    const esperada = createHmac('sha256', pem)
      .update(`${cab}.${carga}`).digest('base64url');
    if (esperada !== firma) throw new Error('firma HS256 no válida');
    return datos();
  }
  if (alg === 'ES256') {
    const mensaje = Buffer.from(`${cab}.${carga}`);
    const opciones = { key: clave, dsaEncoding: 'ieee-p1363' } as const;
    if (!verify('sha256', mensaje, opciones, b64(firma!))) {
      throw new Error('firma ES256 no válida');
    }
    return datos();
  }
  throw new Error(`algoritmo ${alg} desconocido`);
}
