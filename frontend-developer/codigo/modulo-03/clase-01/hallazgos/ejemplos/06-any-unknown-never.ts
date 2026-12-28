function viaAny(valor: any) {
  return valor.no.existe.nunca;
}

function viaUnknown(valor: unknown) {
  return valor.length;
}

function comprobado(valor: unknown): number {
  if (typeof valor === "string") return valor.length;
  return 0;
}

function falla(mensaje: string): never {
  throw new Error(mensaje);
}

const texto = "12";
const numero: number = JSON.parse(texto);
console.log(viaAny, viaUnknown, comprobado, falla, numero.toFixed(1));
