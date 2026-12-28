import { createReadStream, createWriteStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { Readable, Transform, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGzip, createGunzip } from 'node:zlib';

// Legible -> transformación -> escribible
const mayusculas = new Transform({
  transform(trozo, _codificacion, listo) {
    listo(null, trozo.toString().toUpperCase());
  },
});
const mostrar = new Writable({
  write(trozo: Buffer, _codificacion, listo) {
    console.log('escribe:', trozo.toString().trimEnd());
    listo();
  },
});
await pipeline(Readable.from(['hola\n', 'mundo\n']), mayusculas, mostrar);

// Un archivo, comprimido sin cargarlo entero en memoria
await pipeline(createReadStream('notas.json'), createGzip(), createWriteStream('/tmp/notas.json.gz'));
console.log('original', (await stat('notas.json')).size, 'bytes; comprimido', (await stat('/tmp/notas.json.gz')).size, 'bytes');

// Y de vuelta, para comprobar
const trozos: Buffer[] = [];
for await (const trozo of createReadStream('/tmp/notas.json.gz').pipe(createGunzip())) trozos.push(trozo as Buffer);
console.log('idéntico al original:', Buffer.concat(trozos).toString() === (await readFile('notas.json', 'utf8')));

// pipeline avisa de los fallos: un archivo que no existe
try {
  await pipeline(createReadStream('no-existe.json'), createGzip(), createWriteStream('/tmp/x.gz'));
} catch (error) {
  console.log((error as NodeJS.ErrnoException).code);
}
