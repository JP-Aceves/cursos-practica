import { hashPassword } from './password.ts';

const mediana = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
const combinaciones = [
  { memory: 12288, passes: 3, parallelism: 1 },
  { memory: 19456, passes: 2, parallelism: 1 },
  { memory: 47104, passes: 1, parallelism: 1 },
  { memory: 65536, passes: 3, parallelism: 4 },
];
console.log('memoria KiB | pasadas | hilos | ms (mediana de 7)');
for (const c of combinaciones) {
  const ms: number[] = [];
  for (let i = 0; i < 7; i++) {
    const t = performance.now();
    await hashPassword('correcto caballo bateria grapa', c);
    ms.push(performance.now() - t);
  }
  console.log(`${c.memory} | ${c.passes} | ${c.parallelism} | ${mediana(ms).toFixed(1)}`);
}
