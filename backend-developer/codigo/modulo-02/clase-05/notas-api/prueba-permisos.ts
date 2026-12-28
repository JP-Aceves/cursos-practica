import { readFile } from 'node:fs/promises';

async function intentar(nombre: string, accion: () => Promise<unknown>) {
  try {
    await accion();
    console.log(`${nombre}: permitido`);
  } catch (error) {
    const e = error as NodeJS.ErrnoException & { cause?: NodeJS.ErrnoException };
    console.log(`${nombre}: ${e.cause?.code ?? e.code}`);
  }
}

await intentar('leer package.json', () => readFile('package.json', 'utf8'));
await intentar('leer /etc/passwd', () => readFile('/etc/passwd', 'utf8'));
await intentar('leer data/enlace (symlink a /etc/passwd)', () => readFile('data/enlace', 'utf8'));
await intentar('leer la variable PORT', async () => { if (process.env.PORT === undefined) throw new Error('vacía'); });
await intentar('conectar a la red', () => fetch('http://localhost:3999/'));
