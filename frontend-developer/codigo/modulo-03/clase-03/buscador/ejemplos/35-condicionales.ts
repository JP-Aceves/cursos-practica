type ElementoDe<T> = T extends (infer E)[] ? E : T;
type SoloLectura<T> = { readonly [K in keyof T]: T[K] };
type Tamano = 'sm' | 'lg';
type Clase = `btn-${Tamano}`;

const a: ElementoDe<string[]> = 'texto';
const b: ElementoDe<number> = 3;
const c: ElementoDe<string[] | number> = 4;
const fijo: SoloLectura<{ id: string }> = { id: 'x' };
const d: Clase = 'btn-sm';
console.log(a, b, c, fijo, d);

const mal1: ElementoDe<string[]> = 5;
fijo.id = 'y';
const mal2: Clase = 'btn-md';
console.log(mal1, mal2);
