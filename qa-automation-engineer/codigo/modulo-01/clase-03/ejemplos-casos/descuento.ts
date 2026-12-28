// Un cupón del 10 % solo se aplica a pedidos de 3.000 céntimos o más.
export function totalConCupon(subtotalCentimos: number, hayCupon: boolean): number {
  if (hayCupon && subtotalCentimos >= 3000) {
    return Math.round(subtotalCentimos * 0.9);
  }
  return subtotalCentimos;
}
