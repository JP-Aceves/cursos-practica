// Dos formas de pedir la página siguiente cuando alguien borra entre medias.
type Fila = { id: number };

let filas: Fila[] = [1, 2, 3, 4, 5, 6].map((id) => ({ id }));
const ids = (pagina: Fila[]) => pagina.map((f) => f.id);

const porOffset = (offset: number, limite: number) => filas.slice(offset, offset + limite);
const porCursor = (despuesDe: number, limite: number) => filas.filter((f) => f.id > despuesDe).slice(0, limite);

const primeraPorOffset = porOffset(0, 2);
const primeraPorCursor = porCursor(0, 2);
console.log('Página 1:', ids(primeraPorOffset)); // [1, 2]

filas = filas.filter((f) => f.id !== 1); // alguien borra el id 1

console.log('Página 2 por offset:', ids(porOffset(2, 2))); // se salta el 3
console.log('Página 2 por cursor:', ids(porCursor(primeraPorCursor.at(-1)!.id, 2)));

// Y si lo nuevo entra al principio (orden de más nuevo a más viejo):
let recientes = [6, 5, 4, 3, 2, 1].map((id) => ({ id }));
const pagina1 = recientes.slice(0, 2).map((f) => f.id);
recientes = [{ id: 7 }, ...recientes]; // alguien crea el 7
const pagina2 = recientes.slice(2, 4).map((f) => f.id);
console.log('Más nuevo primero, página 1 y 2 por offset:', pagina1, pagina2); // el 5 sale dos veces
const cursor = pagina1.at(-1)!;
console.log('Más nuevo primero, página 2 por cursor:', recientes.filter((f) => f.id < cursor).slice(0, 2).map((f) => f.id));
