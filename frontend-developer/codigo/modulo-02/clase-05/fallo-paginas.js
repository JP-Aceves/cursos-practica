const datos = new FormData();
datos.set("paginas", "300");
const total = 100;
console.log(typeof datos.get("paginas"));
console.log(total + datos.get("paginas"));
console.log(total + Number(datos.get("paginas")));
