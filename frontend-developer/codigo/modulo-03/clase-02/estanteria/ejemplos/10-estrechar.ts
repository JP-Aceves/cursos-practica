function describir(valor: string | number | null): string {
  if (valor === null) return 'sin valor';
  if (typeof valor === 'string') return `texto de ${valor.length} letras`;
  return `número ${valor.toFixed(1)}`;
}

function fecha(valor: string | Date): string {
  if (valor instanceof Date) return valor.toISOString().slice(0, 10);
  return valor;
}

function area(figura: { radio: number } | { lado: number }): number {
  if ('radio' in figura) return Math.PI * figura.radio ** 2;
  return figura.lado ** 2;
}

console.log(describir('Dune'), describir(12), describir(null));
console.log(fecha(new Date('2026-11-22')), fecha('22/11/2026'));
console.log(area({ radio: 1 }).toFixed(2), area({ lado: 3 }));
