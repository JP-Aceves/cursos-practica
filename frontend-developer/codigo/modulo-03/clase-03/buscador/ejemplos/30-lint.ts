const boton = document.querySelector('button');

async function guardar(): Promise<void> {
  await fetch('/guardar', { method: 'POST' });
}

boton?.addEventListener('click', () => {
  guardar();
});
boton?.addEventListener('click', guardar);

const datos = JSON.parse('{"paginas": 300}');
const paginas: number = datos.paginas;
console.log(paginas);
