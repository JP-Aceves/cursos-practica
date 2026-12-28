import { PassThrough, Writable, Readable, pipeline } from 'node:stream';

function destino(nombre: string) {
  return new Writable({ write(_trozo, _codificacion, listo) { listo(); } })
    .on('close', () => console.log(`${nombre}: destino cerrado`));
}

function origenQueFalla() {
  let enviado = false;
  return new Readable({
    read() {
      if (enviado) return;
      enviado = true;
      this.push('dato');
      setImmediate(() => this.destroy(new Error('fallo del origen')));
    },
  });
}

// Con pipe: el error del origen no cierra el destino
const destinoPipe = destino('pipe');
origenQueFalla()
  .on('error', (error) => console.log('pipe: error recibido ->', error.message))
  .pipe(destinoPipe);

setTimeout(() => {
  console.log(`pipe: destino destruido = ${destinoPipe.destroyed}`);

  // Con pipeline: se destruyen todos
  const destinoPipeline = destino('pipeline');
  pipeline(origenQueFalla(), new PassThrough(), destinoPipeline, (error) => {
    console.log('pipeline: error recibido ->', error?.message);
    setImmediate(() => console.log(`pipeline: destino destruido = ${destinoPipeline.destroyed}`));
  });
}, 100);
