// Regla de Colmado: un socio no paga envío; un no socio no paga si el pedido
// llega a 5.000 céntimos, y paga 499 si no.
export function envioCentimos(esSocio: boolean, subtotalCentimos: number): number {
  if (esSocio) return 0;
  return subtotalCentimos >= 5000 ? 0 : 499;
}
