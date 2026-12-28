import { entornoServidor } from '../shared/env.ts';

const entorno = entornoServidor();
console.log('Entorno válido:', Object.keys(entorno).join(', '));
