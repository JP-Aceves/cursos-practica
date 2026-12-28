// La misma regla con un > donde debía haber un >=.
export function envioCentimos(esSocio: boolean, subtotalCentimos: number): number {
  if (esSocio) return 0;
  return subtotalCentimos > 5000 ? 0 : 499;
}
