import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';

console.log(randomUUID().length, /^[0-9a-f-]{36}$/.test(randomUUID()), randomUUID() === randomUUID());

console.log(createHash('sha256').update('hola').digest('hex'));
console.log(createHash('sha256').update('hola').digest('base64url'));

// El hash de un archivo, por trozos
const hash = createHash('sha256');
await pipeline(createReadStream('notas.json'), hash);
console.log(hash.digest('hex'));
