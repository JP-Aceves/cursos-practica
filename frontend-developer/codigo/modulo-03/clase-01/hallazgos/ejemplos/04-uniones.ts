type Medida = string | number;
type Talla = "sm" | "md" | "lg";

function ancho(valor: Medida): string {
  return valor.toUpperCase();
}

function pedir(talla: Talla): string {
  return `camiseta-${talla}`;
}

console.log(ancho(10), pedir("xl"));
