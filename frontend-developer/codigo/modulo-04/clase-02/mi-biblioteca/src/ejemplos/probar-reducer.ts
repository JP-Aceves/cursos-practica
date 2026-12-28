import { LIBROS } from '../datos.ts';
import { librosReducer } from '../estado/librosReducer.ts';

const a = librosReducer(LIBROS, { tipo: 'anadir', id: 'l4', titulo: 'Pedro Páramo', autor: 'Juan Rulfo' });
const b = librosReducer(a, { tipo: 'alternar-favorito', id: 'l2' });
const c = librosReducer(b, { tipo: 'borrar', id: 'l1' });

console.log(LIBROS.length, a.length, b.length, c.length);
console.log(c.map((l) => `${l.titulo}${l.favorito ? ' (favorito)' : ''}`));
console.log('el original no cambia:', LIBROS[0]?.titulo, LIBROS.length);
