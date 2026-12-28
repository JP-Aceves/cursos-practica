// Imprime el árbol de accesibilidad de una página, con Chrome y el protocolo de DevTools.
// Uso: node arbol.mjs <url> [--sin-texto]
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");

const [url, bandera] = process.argv.slice(2);
const navegador = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
});
const pagina = await navegador.newPage();
await pagina.goto(url);
const cdp = await pagina.context().newCDPSession(pagina);
const { nodes } = await cdp.send("Accessibility.getFullAXTree");

const porId = new Map(nodes.map((n) => [n.nodeId, n]));
const ocultos = new Set(["generic", "none", "InlineTextBox", "LineBreak", "ListMarker", "LabelText"]);
const propiedades = ["level", "pressed", "expanded", "checked", "disabled", "focusable", "invalid", "required"];

function linea(n) {
  const rol = n.role?.value === "StaticText" ? "texto" : (n.role?.value ?? "");
  const nombre = n.name?.value ? ` "${n.name.value}"` : "";
  const props = (n.properties ?? [])
    .filter((p) => propiedades.includes(p.name) && !(["invalid", "required", "disabled"].includes(p.name) && (p.value.value === false || p.value.value === "false")))
    .map((p) => (p.value.value === true ? p.name : `${p.name}=${p.value.value}`));
  return `${rol}${nombre}${props.length ? ` [${props.join(", ")}]` : ""}`;
}

const conNombre = new Set(["link", "button", "heading", "menuitem", "tab", "option"]);

function recorrer(n, nivel, padre) {
  const rol = n.role?.value ?? "";
  const repite = rol === "StaticText" && conNombre.has(padre?.role?.value);
  const salta = n.ignored || ocultos.has(rol) || repite || (rol === "StaticText" && bandera === "--sin-texto");
  if (!salta) console.log(`${"  ".repeat(nivel)}${linea(n)}`);
  for (const id of n.childIds ?? []) recorrer(porId.get(id), salta ? nivel : nivel + 1, n);
}
recorrer(nodes[0], 0, null);
await navegador.close();
