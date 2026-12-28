// Comprobar y guardar con un await en medio: lo que pasará con una base de datos.
const esperar = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function vender(conEsperaEnMedio: boolean) {
  const evento = { aforo: 10, vendidas: 0 };
  async function comprar() {
    if (evento.vendidas >= evento.aforo) return false;
    if (conEsperaEnMedio) await esperar(1); // la base de datos tarda
    evento.vendidas += 1;
    return true;
  }
  const resultados = await Promise.all(Array.from({ length: 50 }, comprar));
  return { aceptadas: resultados.filter(Boolean).length, vendidas: evento.vendidas };
}

console.log('sin await en medio:', await vender(false));
console.log('con await en medio:', await vender(true));
