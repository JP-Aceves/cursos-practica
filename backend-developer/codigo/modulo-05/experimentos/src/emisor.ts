import { createServer } from 'node:http';
import { createHash, generateKeyPairSync, randomBytes } from 'node:crypto';
import { SignJWT, exportJWK } from 'jose';

// Emisor OIDC de juguete: no autentica a nadie, solo enseña el flujo.
const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', alg: 'ES256', use: 'sig' };
const codigos = new Map<string, { challenge: string; nonce: string; usado: boolean }>();

export function arrancarEmisor(puerto: number) {
  const base = `http://localhost:${puerto}`;
  const servidor = createServer(async (req, res) => {
    const url = new URL(req.url!, base);
    const json = (o: unknown, estado = 200) => {
      res.writeHead(estado, { 'content-type': 'application/json' }).end(JSON.stringify(o));
    };
    if (url.pathname === '/.well-known/openid-configuration') {
      return json({ issuer: base, authorization_endpoint: `${base}/authorize`,
        token_endpoint: `${base}/token`, jwks_uri: `${base}/jwks.json`,
        id_token_signing_alg_values_supported: ['ES256'], code_challenge_methods_supported: ['S256'] });
    }
    if (url.pathname === '/jwks.json') return json({ keys: [jwk] });
    if (url.pathname === '/authorize') {
      const q = url.searchParams;
      if (q.get('code_challenge_method') !== 'S256') return json({ error: 'invalid_request' }, 400);
      const codigo = randomBytes(16).toString('base64url');
      codigos.set(codigo, { challenge: q.get('code_challenge')!, nonce: q.get('nonce')!, usado: false });
      const vuelta = new URL(q.get('redirect_uri')!);
      vuelta.searchParams.set('code', codigo);
      vuelta.searchParams.set('state', q.get('state')!);
      res.writeHead(302, { location: vuelta.toString() }).end();
      return;
    }
    if (url.pathname === '/token' && req.method === 'POST') {
      let cuerpo = '';
      for await (const trozo of req) cuerpo += trozo;
      const f = new URLSearchParams(cuerpo);
      const c = codigos.get(f.get('code') ?? '');
      if (!c || c.usado) return json({ error: 'invalid_grant' }, 400);
      c.usado = true; // un código vale una sola vez
      const huella = createHash('sha256').update(f.get('code_verifier') ?? '').digest('base64url');
      if (huella !== c.challenge) return json({ error: 'invalid_grant' }, 400);
      const firmar = (extra: Record<string, unknown>, aud: string) => new SignJWT(extra)
        .setProtectedHeader({ alg: 'ES256', kid: 'k1' }).setIssuer(base).setAudience(aud)
        .setSubject('usuario-42').setIssuedAt().setExpirationTime('5m').sign(privateKey);
      return json({ token_type: 'Bearer',
        id_token: await firmar({ nonce: c.nonce, email: 'ana@example.com' }, 'cliente-taquilla'),
        access_token: await firmar({ scope: 'pedidos' }, 'taquilla') });
    }
    json({ error: 'not_found' }, 404);
  });
  return new Promise<{ base: string; cerrar: () => void }>((ok) =>
    servidor.listen(puerto, () => ok({ base, cerrar: () => servidor.close() })));
}
