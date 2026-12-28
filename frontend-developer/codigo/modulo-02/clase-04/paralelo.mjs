import { arrancar } from "./servidor.mjs";
const servidor = await arrancar();
const base = `http://127.0.0.1:${servidor.address().port}`;
const pedir = (ruta) => fetch(base + ruta).then((r) => r.json());
const ms = (inicio) => Math.round((performance.now() - inicio) / 100) * 100;

let t = performance.now();
for (const ruta of ["/lento", "/lento", "/lento"]) await pedir(ruta);
console.log("en bucle:", ms(t), "ms");

t = performance.now();
const todas = await Promise.all(["/lento", "/lento", "/lento"].map(pedir));
console.log("Promise.all:", ms(t), "ms", todas.length, "respuestas");

t = performance.now();
const resultados = await Promise.allSettled([pedir("/lento"), pedir("/lecturas.json"), fetch("http://127.0.0.1:9/")]);
console.log(resultados.map((r) => r.status));

const control = new AbortController();
setTimeout(() => control.abort(), 50);
try {
  await fetch(base + "/lento", { signal: control.signal });
} catch (error) {
  console.log(error.name + ": " + error.message);
}
servidor.close();
