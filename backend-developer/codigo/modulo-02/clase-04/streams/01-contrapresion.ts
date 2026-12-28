import { Writable } from 'node:stream';

const lento = new Writable({
  highWaterMark: 16, // el umbral del búfer interno, en bytes
  write(trozo, _codificacion, listo) {
    setTimeout(listo, 5); // tarda 5 ms en procesar cada trozo
  },
});

let escritos = 0;
function escribir() {
  while (escritos < 6) {
    const cabe = lento.write('0123456789'); // 10 bytes
    escritos++;
    console.log(`write ${escritos} devolvió ${cabe}`);
    if (!cabe) {
      console.log('el búfer está lleno: paro hasta drain');
      lento.once('drain', () => {
        console.log('drain: puedo seguir');
        escribir();
      });
      return;
    }
  }
  lento.end();
}
escribir();
