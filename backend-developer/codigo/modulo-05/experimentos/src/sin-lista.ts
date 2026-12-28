import { createHmac, generateKeyPairSync } from 'node:crypto';
import { jwtVerify } from 'jose';

const { publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
const pem = publicKey.export({ type: 'spki', format: 'pem' }) as string;
const cuerpo = `${b64({ alg: 'HS256' })}.${b64({ sub: 'mallory', rol: 'admin' })}`;
const hs256 = `${cuerpo}.${createHmac('sha256', pem).update(cuerpo).digest('base64url')}`;

try { await jwtVerify(hs256, publicKey); console.log('acepta'); }
catch (e) { console.log('sin lista de algoritmos:', (e as { code?: string }).code, '-', (e as Error).message); }
