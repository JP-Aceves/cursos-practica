type Nota = { id: string }; const n: Nota = { id: 'x' }; console.log('type e interface: ok', n);
interface Otra { a: number }
const o: Otra = { a: 1 } satisfies Otra; console.log(o);
