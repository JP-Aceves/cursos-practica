// Convierte «12,50» en 1250 céntimos. Un texto que no es un precio avisa y da 0.
export function aCentimos(texto: string): number {
  const limpio = texto.trim().replace(',', '.')
  const euros = Number(limpio)
  if (limpio === '' || Number.isNaN(euros) || euros < 0) {
    console.warn(`Precio no válido: «${texto}»`)
    return 0
  }
  return Math.round(euros * 100)
}
