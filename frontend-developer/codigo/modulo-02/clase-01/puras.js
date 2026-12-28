let descuento = 0.1;
function conDescuentoImpura(precio) {
  descuento = descuento + 0.05;
  return precio * (1 - descuento);
}
console.log(conDescuentoImpura(100));
console.log(conDescuentoImpura(100));

function conDescuento(precio, tasa) {
  return precio * (1 - tasa);
}
console.log(conDescuento(100, 0.1));
console.log(conDescuento(100, 0.1));
