import { createHash, randomBytes } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { arrancarEmisor } from './emisor.ts';

const emisor = await arrancarEmisor(4000);
const meta = await (await fetch(`${emisor.base}/.well-known/openid-configuration`)).json();
const redirect = 'http://localhost:3000/callback';

// 1) El cliente inventa el secreto y su huella, el estado y el nonce
const verifier = randomBytes(32).toString('base64url');
const challenge = createHash('sha256').update(verifier).digest('base64url');
const state = randomBytes(8).toString('base64url');
const nonce = randomBytes(8).toString('base64url');

// 2) Pide el código al navegador (aquí, un fetch que no sigue la redirección)
const auth = new URL(meta.authorization_endpoint);
Object.entries({ response_type: 'code', client_id: 'cliente-taquilla', redirect_uri: redirect,
  code_challenge: challenge, code_challenge_method: 'S256', state, nonce, scope: 'openid email' })
  .forEach(([k, v]) => auth.searchParams.set(k, v));
const r = await fetch(auth, { redirect: 'manual' });
const vuelta = new URL(r.headers.get('location')!);
console.log('redirige a:', vuelta.origin + vuelta.pathname, '| state igual:', vuelta.searchParams.get('state') === state);
const code = vuelta.searchParams.get('code')!;

// 3) Canjea el código; primero con un verifier falso, luego con el bueno, luego repetido
const canjear = async (v: string) => {
  const res = await fetch(meta.token_endpoint, { method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirect,
      client_id: 'cliente-taquilla', code_verifier: v }) });
  return { estado: res.status, cuerpo: await res.json() };
};
const falso = await canjear('x'.repeat(43));
console.log('verifier falso:', falso.estado, JSON.stringify(falso.cuerpo));
const bueno = await canjear(verifier);
console.log('el código ya se quemó con el intento falso:', bueno.estado, JSON.stringify(bueno.cuerpo));

// 4) Un código nuevo, con el verifier bueno, y validación del ID token contra el JWKS
const r2 = await fetch(auth, { redirect: 'manual' });
const code2 = new URL(r2.headers.get('location')!).searchParams.get('code')!;
const ok = await fetch(meta.token_endpoint, { method: 'POST',
  headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ grant_type: 'authorization_code', code: code2, redirect_uri: redirect,
    client_id: 'cliente-taquilla', code_verifier: verifier }) });
const tokens = await ok.json();
const jwks = createRemoteJWKSet(new URL(meta.jwks_uri));
const opciones = { issuer: meta.issuer, algorithms: ['ES256'] };
const { payload, protectedHeader } = await jwtVerify(tokens.id_token, jwks,
  { ...opciones, audience: 'cliente-taquilla' });
console.log('cabecera:', JSON.stringify(protectedHeader));
console.log('nonce coincide:', payload.nonce === nonce, '| sub:', payload.sub, '| aud:', payload.aud);
// El access token es para la API: su audiencia es otra, y el ID token no vale ahí
const api = await jwtVerify(tokens.access_token, jwks,
  { ...opciones, audience: 'taquilla' });
console.log('access token aceptado por la API, scope:', api.payload.scope);
try {
  await jwtVerify(tokens.id_token, jwks, { ...opciones, audience: 'taquilla' });
} catch (e) {
  console.log('el ID token en la API:', (e as { code?: string }).code);
}
emisor.cerrar();
