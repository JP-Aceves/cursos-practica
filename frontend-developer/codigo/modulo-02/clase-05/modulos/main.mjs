import descuento, { conIva, IVA } from "./precios.mjs";
import { mensaje } from "./otro.mjs";

console.log(conIva(1000), descuento(1000), IVA);
console.log(mensaje);
console.log(typeof secreto);
try {
  (function () {
    perezoso = 1;
  })();
} catch (error) {
  console.log(error.name + ": " + error.message);
}
