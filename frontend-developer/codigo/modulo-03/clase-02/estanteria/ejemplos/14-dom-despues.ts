const campo = document.querySelector('#precio');
if (!(campo instanceof HTMLInputElement)) {
  throw new Error('Falta el <input id="precio">');
}
const precio = campo.valueAsNumber;
console.log(precio);
