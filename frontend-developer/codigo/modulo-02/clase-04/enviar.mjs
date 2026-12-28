import { arrancar } from "./servidor.mjs";
const servidor = await arrancar();
const base = `http://127.0.0.1:${servidor.address().port}`;
const nueva = { titulo: "Rayuela", paginas: 600 };

const mal = await fetch(base + "/eco", { method: "POST", body: nueva });
console.log((await mal.json()));

const bien = await fetch(base + "/eco", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(nueva),
});
console.log(await bien.json());
servidor.close();
