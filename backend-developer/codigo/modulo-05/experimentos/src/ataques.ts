import { createHmac, generateKeyPairSync } from 'node:crypto';
import { SignJWT } from 'jose';
import { verificarIngenuo } from './jwt-ingenuo.ts';
import { verificarToken } from './jwt-seguro.ts';

const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
const ahora = Math.floor(Date.now() / 1000);
const carga = { iss: 'https://emisor.local', aud: 'taquilla', sub: 'ana', rol: 'usuario', exp: ahora + 600 };

// El token bueno, firmado por el emisor con ES256
const bueno = await new SignJWT({ rol: 'usuario' }).setProtectedHeader({ alg: 'ES256' })
  .setIssuer('https://emisor.local').setAudience('taquilla').setSubject('ana')
  .setExpirationTime('10m').sign(privateKey);

// Ataque 1: alg none, sin firma, y rol de administrador
const none = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ ...carga, sub: 'mallory', rol: 'admin' })}.`;

// Ataque 2: HS256 firmado con la clave PÚBLICA del emisor como si fuera un secreto
const pem = publicKey.export({ type: 'spki', format: 'pem' }) as string;
const cuerpo = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ ...carga, sub: 'mallory', rol: 'admin' })}`;
const hs256 = `${cuerpo}.${createHmac('sha256', pem).update(cuerpo).digest('base64url')}`;

for (const [nombre, token] of [['bueno', bueno], ['alg none', none], ['HS256 con la pública', hs256]] as const) {
  let ingenuo: string, seguro: string;
  try { ingenuo = 'ACEPTA como ' + String(verificarIngenuo(token, publicKey).sub); }
  catch (e) { ingenuo = 'rechaza (' + (e as Error).message + ')'; }
  try { seguro = 'ACEPTA como ' + String((await verificarToken(token, publicKey)).sub); }
  catch (e) { seguro = 'rechaza (' + (e as { code?: string }).code + ')'; }
  console.log(`${nombre.padEnd(22)} ingenuo: ${ingenuo}`);
  console.log(`${''.padEnd(22)} seguro:  ${seguro}`);
}
