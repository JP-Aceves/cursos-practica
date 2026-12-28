import { randomBytes } from 'node:crypto';
import { SignJWT } from 'jose';

// Un secreto HMAC son 32 bytes aleatorios, nunca una frase: la firma cambia en cada ejecución.
const secreto = randomBytes(32);
const token = await new SignJWT({ rol: 'usuario' })
  .setProtectedHeader({ alg: 'HS256' })
  .setIssuer('https://taquilla.example').setAudience('taquilla')
  .setSubject('01a20186-9442-7edb').setIssuedAt(1_800_000_000)
  .setExpirationTime(1_800_000_900).sign(secreto);

const [cabecera, carga, firma] = token.split('.');
const leer = (parte: string) =>
  JSON.parse(Buffer.from(parte, 'base64url').toString());
console.log('cabecera:', leer(cabecera!));
console.log('carga   :', leer(carga!));
console.log('firma   :', firma, `(${Buffer.from(firma!, 'base64url').length} bytes)`);
// Cualquiera puede leer la carga: la firma no la oculta, solo detecta que alguien la cambie.
