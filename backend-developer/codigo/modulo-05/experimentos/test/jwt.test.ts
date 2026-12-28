import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, generateKeyPairSync, type KeyObject } from 'node:crypto';
import { SignJWT } from 'jose';
import { verificarToken } from '../src/jwt-seguro.ts';

let pub: KeyObject, priv: KeyObject;
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
before(() => { ({ publicKey: pub, privateKey: priv } = generateKeyPairSync('ec', { namedCurve: 'P-256' })); });
const firmar = (alg: string, iss = 'https://emisor.local', aud = 'taquilla', exp = '10m') =>
  new SignJWT({}).setProtectedHeader({ alg }).setIssuer(iss).setAudience(aud).setSubject('ana')
    .setExpirationTime(exp).sign(priv);

test('acepta el token bueno', async () => {
  assert.equal((await verificarToken(await firmar('ES256'), pub)).sub, 'ana');
});
test('rechaza alg none', async () => {
  const t = `${b64({ alg: 'none' })}.${b64({ iss: 'https://emisor.local', aud: 'taquilla', sub: 'x' })}.`;
  await assert.rejects(verificarToken(t, pub), { code: 'ERR_JOSE_ALG_NOT_ALLOWED' });
});
test('rechaza HS256 firmado con la clave pública', async () => {
  const pem = pub.export({ type: 'spki', format: 'pem' }) as string;
  const cuerpo = `${b64({ alg: 'HS256' })}.${b64({ iss: 'https://emisor.local', aud: 'taquilla', sub: 'x' })}`;
  const t = `${cuerpo}.${createHmac('sha256', pem).update(cuerpo).digest('base64url')}`;
  await assert.rejects(verificarToken(t, pub), { code: 'ERR_JOSE_ALG_NOT_ALLOWED' });
});
test('rechaza otro emisor, otra audiencia y un token caducado', async () => {
  await assert.rejects(verificarToken(await firmar('ES256', 'https://otro.local'), pub), { code: 'ERR_JWT_CLAIM_VALIDATION_FAILED' });
  await assert.rejects(verificarToken(await firmar('ES256', undefined, 'otra-api'), pub), { code: 'ERR_JWT_CLAIM_VALIDATION_FAILED' });
  await assert.rejects(verificarToken(await firmar('ES256', undefined, undefined, '-1m'), pub), { code: 'ERR_JWT_EXPIRED' });
});
