import { pbkdf2 } from 'node:crypto';

const inicio = performance.now();
const marca = () => `${Math.round(performance.now() - inicio)} ms`;

for (let i = 1; i <= 8; i++) {
  pbkdf2('clave', 'sal', 400_000, 64, 'sha512', () =>
    console.log(`pbkdf2 ${i} termina a los ${marca()}`));
}
setTimeout(() => console.log(`timer de 50 ms atendido a los ${marca()}`), 50);
