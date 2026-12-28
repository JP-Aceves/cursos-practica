import { generateKeyPair, jwtVerify, SignJWT } from 'jose';

const { publicKey, privateKey } = await generateKeyPair('ES256');
const token = await new SignJWT({ sub: 'ana' }) // sin setExpirationTime
  .setProtectedHeader({ alg: 'ES256' })
  .setIssuer('https://emisor.local').setAudience('taquilla').sign(privateKey);
const opciones = { algorithms: ['ES256'], issuer: 'https://emisor.local', audience: 'taquilla' };
const { payload } = await jwtVerify(token, publicKey, opciones);
console.log('sin exp, sin requiredClaims:', payload.sub);
try {
  await jwtVerify(token, publicKey, { ...opciones, requiredClaims: ['exp'] });
} catch (e) {
  console.log('con requiredClaims [exp]:', (e as { code: string }).code);
}
