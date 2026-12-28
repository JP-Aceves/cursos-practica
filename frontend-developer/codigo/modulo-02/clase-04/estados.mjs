import { arrancar } from "./servidor.mjs";
const servidor = await arrancar();
const base = `http://127.0.0.1:${servidor.address().port}`;

async function pedirJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} respondió ${res.status}`);
  return res.json();
}

const pantalla = { estado: "inicio", texto: "" };
function mostrar(estado, texto) {
  pantalla.estado = estado;
  pantalla.texto = texto;
  console.log(`[${estado}] ${texto}`);
}

async function iniciar(ruta) {
  mostrar("cargando", "Cargando…");
  try {
    const lecturas = await pedirJSON(base + ruta);
    mostrar("listo", `${lecturas.length} lecturas`);
  } catch (error) {
    mostrar("error", "No se ha podido cargar el catálogo. [Reintentar]");
    console.error(error.message.replace(base, ""));
  }
}
await iniciar("/no-existe.json");
await iniciar("/lecturas.json");
servidor.close();
