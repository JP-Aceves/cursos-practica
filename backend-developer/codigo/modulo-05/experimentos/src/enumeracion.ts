import { hashPassword, verifyPassword } from './password.ts';

const usuarios = new Map([['ana@example.com', await hashPassword('la contraseña de ana')]]);
const falso = await hashPassword('nadie usa esta contraseña'); // hash de relleno, mismo coste

async function loginMal(email: string, clave: string) {
  const guardado = usuarios.get(email);
  if (!guardado) return false; // sale sin gastar Argon2: se nota en el tiempo
  return verifyPassword(clave, guardado);
}
async function loginBien(email: string, clave: string) {
  const guardado = usuarios.get(email) ?? falso; // siempre se verifica algo
  const ok = await verifyPassword(clave, guardado);
  return usuarios.has(email) && ok;
}

const mediana = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
async function ms(f: (e: string, c: string) => Promise<boolean>, email: string) {
  const t: number[] = [];
  for (let i = 0; i < 15; i++) {
    const t0 = performance.now();
    await f(email, 'intento equivocado');
    t.push(performance.now() - t0);
  }
  return mediana(t).toFixed(2);
}
for (const [nombre, f] of [['mal', loginMal], ['bien', loginBien]] as const) {
  console.log(`login ${nombre}: existe ${await ms(f, 'ana@example.com')} ms | no existe ${await ms(f, 'otro@example.com')} ms`);
}
