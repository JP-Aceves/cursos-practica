function longitud(x: string): number;
function longitud(x: string[]): number;
function longitud(x: string | string[]): number {
  return x.length;
}

function longitudUnion(x: string | string[]): number {
  return x.length;
}

function fecha(milisegundos: number): Date;
function fecha(anio: number, mes: number, dia: number): Date;
function fecha(a: number, mes?: number, dia?: number): Date {
  return mes === undefined || dia === undefined ? new Date(a) : new Date(a, mes - 1, dia);
}

console.log(longitud('Dune'), longitudUnion(['a', 'b']));
console.log(fecha(0).getTime(), fecha(2026, 11, 22).getDate());

const texto: string | string[] = Math.random() > 0.5 ? 'a' : ['a'];
console.log(longitudUnion(texto));
console.log(longitud(texto));
