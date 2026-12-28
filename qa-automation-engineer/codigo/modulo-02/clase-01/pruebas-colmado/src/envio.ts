// El oráculo del envío: lo que Colmado debería cobrar según su regla.
const UMBRAL_ENVIO_GRATIS_CENTIMOS = 5000;
const TARIFA_ENVIO_CENTIMOS = 499;

export function envioEsperado(subtotalCentimos: number, esSocio: boolean): number {
  if (esSocio) return 0;
  return subtotalCentimos >= UMBRAL_ENVIO_GRATIS_CENTIMOS ? 0 : TARIFA_ENVIO_CENTIMOS;
}
