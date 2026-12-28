// La regla de bolsillo para dos proporciones (alfa 5 %, potencia 80 %): n ≈ 16·p·(1 − p) / δ²
// por variante, con p la conversión de partida y δ la diferencia absoluta que quieres detectar.
// Es una aproximación: sirve para saber si un A/B tiene sentido, no para sustituir a una plataforma.

const comprobar = (base: number) => {
  if (!(base > 0 && base < 1)) throw new RangeError(`La conversión de partida va entre 0 y 1: ${base}`);
};

// La resta de 1e-9 evita que un 30.400,000000000004 por el redondeo de los decimales pida un usuario de más.
export function muestraPorVariante(base: number, mejoraRelativa: number): number {
  comprobar(base);
  if (!(mejoraRelativa > 0)) throw new RangeError(`La mejora que buscas debe ser positiva: ${mejoraRelativa}`);
  const delta = base * mejoraRelativa;
  return Math.ceil((16 * base * (1 - base)) / delta ** 2 - 1e-9);
}

// Lo contrario: con `usuariosPorVariante`, la mejora relativa más pequeña que el test puede ver.
export function efectoDetectable(base: number, usuariosPorVariante: number): number {
  comprobar(base);
  if (!(usuariosPorVariante > 0)) throw new RangeError(`Hacen falta usuarios: ${usuariosPorVariante}`);
  return Math.sqrt((16 * base * (1 - base)) / usuariosPorVariante) / base;
}

// Semanas que tarda un test en reunir su muestra con las altas semanales que llegan a todo el producto.
export function semanasNecesarias(base: number, mejoraRelativa: number, altasPorSemana: number): number {
  return (2 * muestraPorVariante(base, mejoraRelativa)) / altasPorSemana;
}
