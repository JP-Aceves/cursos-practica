const modo = "oscuro";
let tono = "oscuro";
const ajustes = { modo: "oscuro" };
const fijos = { modo: "oscuro" } as const;

type Modo = "claro" | "oscuro";
const a: Modo = modo;
const b: Modo = tono;
const c: Modo = ajustes.modo;
const d: Modo = fijos.modo;
console.log(a, b, c, d);
