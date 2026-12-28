type Paleta = Record<string, string | number[]>;

const anotada: Paleta = { primario: '#0a0', secundario: [10, 20, 30] };
console.log(anotada.primario.toUpperCase());

const colores = { primario: '#0a0', secundario: [10, 20, 30] } satisfies Paleta;
console.log(colores.primario.toUpperCase(), colores.secundario.map((n) => n * 2));

const rota = { primario: 5 } satisfies Paleta;
console.log(rota);
