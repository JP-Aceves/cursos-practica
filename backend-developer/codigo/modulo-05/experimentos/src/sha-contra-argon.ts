import { createHash } from 'node:crypto';
import { hashPassword } from './password.ts';

const mediana = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

// 1) cuántos SHA-256 por segundo, medidos en 5 pasadas de 0,5 s
const tasas: number[] = [];
for (let r = 0; r < 5; r++) {
  const fin = performance.now() + 500;
  let n = 0;
  while (performance.now() < fin) {
    for (let i = 0; i < 1000; i++) createHash('sha256').update('clave' + n++).digest();
  }
  tasas.push(n / 0.5);
}
console.log('sha256 por segundo (mediana de 5):', Math.round(mediana(tasas)));

// 2) cuánto tarda un hash Argon2id con el coste de OWASP, mediana de 7
const tiempos: number[] = [];
for (let r = 0; r < 7; r++) {
  const t = performance.now();
  await hashPassword('correcto caballo bateria grapa');
  tiempos.push(performance.now() - t);
}
console.log('argon2id por hash, ms (mediana de 7):', mediana(tiempos).toFixed(1));
console.log('argon2id por segundo, un hilo:', (1000 / mediana(tiempos)).toFixed(1));

// 3) la misma contraseña, dos usuarios
const dos = (f: (s: string) => string) => [f('123456'), f('123456')];
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
console.log('sha256  ', dos(sha));
console.log('argon2id', [await hashPassword('123456'), await hashPassword('123456')]);
