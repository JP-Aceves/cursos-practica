const campo = document.querySelector('#precio') as HTMLInputElement;
const otro = document.querySelector<HTMLInputElement>('#nombre')!;
const precio = campo.valueAsNumber;
console.log(precio, otro.value);
