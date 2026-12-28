console.log("precios.mjs evaluado");
let secreto = 1;
export const IVA = 0.21;
export function conIva(base) {
  return Math.round(base * (1 + IVA));
}
export default function descuento(base) {
  return base - 100;
}
