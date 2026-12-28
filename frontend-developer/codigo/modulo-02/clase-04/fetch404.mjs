import { arrancar } from "./servidor.mjs";
const servidor = await arrancar();
const base = `http://127.0.0.1:${servidor.address().port}`;

const bien = await fetch(base + "/lecturas.json");
console.log(bien.status, bien.ok, bien.headers.get("content-type"));
console.log(await bien.json());

const mal = await fetch(base + "/no-existe.json");
console.log(mal.status, mal.ok, mal.statusText);
try {
  await mal.json();
} catch (error) {
  console.log(error.name + ": " + error.message);
}

async function pedirJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} respondió ${res.status}`);
  return res.json();
}
try {
  await pedirJSON(base + "/no-existe.json");
} catch (error) {
  console.log(error.message.replace(base, ""));
}

try {
  await fetch("http://127.0.0.1:9/");
} catch (error) {
  console.log(error.name + ": " + error.message);
}

const res = await fetch(base + "/lecturas.json");
await res.json();
console.log(res.bodyUsed);
try {
  await res.json();
} catch (error) {
  console.log(error.name + ": " + error.message);
}
servidor.close();
