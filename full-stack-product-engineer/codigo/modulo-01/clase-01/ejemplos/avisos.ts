let inicio = performance.now();
const marca = (texto: string) => console.log(`${Math.round(performance.now() - inicio)} ms  ${texto}`);

function avisar(canal: string, tardaMs: number, falla: boolean): Promise<string> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      marca(`${canal} ${falla ? 'falla' : 'enviado'}`);
      if (falla) reject(new Error(`${canal} no responde`));
      else resolve(canal);
    }, tardaMs);
  });
}

const intentos = () => [avisar('correo', 50, false), avisar('chat', 100, true), avisar('webhook', 200, false)];

try {
  await Promise.all(intentos());
} catch (error) {
  marca(`Promise.all rechaza: ${error instanceof Error ? error.message : error}`);
}
await new Promise((resolve) => setTimeout(resolve, 300));
console.log('---');

inicio = performance.now();
const resultados = await Promise.allSettled(intentos());
marca('allSettled termina');
for (const r of resultados) {
  console.log(r.status === 'fulfilled' ? `ok: ${r.value}` : `fallo: ${String(r.reason)}`);
}
