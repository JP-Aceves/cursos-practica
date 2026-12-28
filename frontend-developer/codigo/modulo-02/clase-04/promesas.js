const espera = (ms, valor) => new Promise((ok) => setTimeout(() => ok(valor), ms));
const falla = (ms) => new Promise((_, no) => setTimeout(() => no(new Error("rechazada")), ms));

const p = espera(10, "hecho");
console.log(p);
p.then((v) => console.log("then:", v, p));

async function conAwait() {
  const v = await espera(5, "valor");
  console.log("await:", v);
  try {
    await falla(5);
  } catch (error) {
    console.log("catch:", error.message);
  }
}
conAwait();
console.log(conAwait.constructor.name);
