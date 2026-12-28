let cerrando = false;
let trabajos = 0;
const inicio = Date.now();
const t = () => `${String(Date.now() - inicio).padStart(4)} ms`;

function esperar(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function bucle() {
  while (!cerrando) {
    console.log(t(), `empieza el trabajo ${++trabajos}`);
    await esperar(400);
    console.log(t(), `termina el trabajo ${trabajos}`);
  }
  console.log(t(), 'bucle terminado, nada pendiente');
}

process.on('SIGTERM', () => {
  console.log(t(), 'llega SIGTERM: dejo de aceptar trabajo nuevo');
  cerrando = true;
});

console.log(t(), 'arranca, pid', process.pid === 1 ? '1' : 'otro');
await bucle();
process.exitCode = 0;
