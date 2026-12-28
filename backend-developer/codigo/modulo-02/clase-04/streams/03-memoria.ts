import { Readable, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const modo = process.argv[2] ?? 'pipeline';
const TROZOS = 2400; // 2400 trozos de 64 KiB: unos 157 MB
const TROZO = 65536;

// Un origen rápido, como un disco o una red que va muy por delante del destino
let enviados = 0;
const origen = new Readable({
  read() {
    this.push(enviados++ < TROZOS ? Buffer.alloc(TROZO) : null);
  },
});

let recibidos = 0;
let colaMaxima = 0;
const destinoLento = new Writable({
  write(trozo: Buffer, _codificacion, listo) {
    recibidos += trozo.length;
    colaMaxima = Math.max(colaMaxima, destinoLento.writableLength);
    setTimeout(listo, 2); // un consumidor lento
  },
});

const inicio = performance.now();
if (modo === 'pipeline') {
  await pipeline(origen, destinoLento);
} else {
  await new Promise<void>((resolve) => {
    origen.on('data', (trozo) => destinoLento.write(trozo)); // ignora la contrapresión
    origen.on('end', () => destinoLento.end());
    destinoLento.on('finish', resolve);
  });
}

const maxMB = Math.round(process.resourceUsage().maxRSS / 1024);
console.log(`${modo}: ${Math.round(recibidos / 1e6)} MB en ${Math.round((performance.now() - inicio) / 1000)} s, cola máxima del destino ${Math.round(colaMaxima / 1e6)} MB, memoria máxima ${maxMB} MB`);
