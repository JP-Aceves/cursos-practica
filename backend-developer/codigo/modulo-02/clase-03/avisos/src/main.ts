import { rotulo } from '#lib/formato.ts';

const puerto = Number(process.env.PUERTO ?? 8080);
const nombre = process.env.NOMBRE_APP ?? 'avisos';
console.log(rotulo(nombre, puerto));
