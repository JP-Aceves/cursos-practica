export const PI_APROX = 3.14;

export function media(valores: number[]): number {
  return valores.reduce((acc, v) => acc + v, 0) / valores.length;
}

export default function maximo(valores: number[]): number {
  return Math.max(...valores);
}
