import type { RequestHandler } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const base = process.env.EMISOR ?? 'http://localhost:4000';
const jwks = createRemoteJWKSet(new URL(`${base}/jwks.json`));
const OPCIONES = { issuer: base, audience: 'taquilla',
  algorithms: ['ES256'], requiredClaims: ['exp'] };

export const exigirBearer: RequestHandler = async (req, res, next) => {
  const token = req.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) {
    res.status(401).set('WWW-Authenticate', 'Bearer').end();
    return;
  }
  try {
    const { payload } = await jwtVerify(token, jwks, OPCIONES);
    res.locals.usuario = { id: payload.sub };
    next();
  } catch {
    res.status(401)
      .set('WWW-Authenticate', 'Bearer error="invalid_token"').end();
  }
};
