import { jwtVerify } from 'jose';
import type { CryptoKey, JWK, JWTPayload, KeyObject } from 'jose';

type Clave = CryptoKey | KeyObject | JWK | Uint8Array;

// Verificador de Taquilla: lista de algoritmos fija y los tres controles registrados.
export async function verificarToken(
  token: string,
  clave: Clave,
): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, clave, {
    algorithms: ['ES256'],
    issuer: 'https://emisor.local',
    audience: 'taquilla',
    requiredClaims: ['exp'],
  });
  return payload;
}
