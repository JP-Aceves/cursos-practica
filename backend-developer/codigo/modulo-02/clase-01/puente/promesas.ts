const esperar = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function tarea(nombre: string, ms: number) {
  await esperar(ms);
  console.log('termina', nombre);
  return nombre.toUpperCase();
}

const promesa = tarea('a', 30);
console.log('la promesa ya existe:', promesa);
await tarea('b', 30);
const resultados = await Promise.all([tarea('d', 40), tarea('e', 10)]);
console.log(resultados, await promesa);
