// Lista los paquetes que más pesan en el bundle a partir de stats.json (rollup-plugin-visualizer, plantilla raw-data).
import { readFileSync } from 'node:fs';

const { nodeParts, nodeMetas } = JSON.parse(readFileSync('stats.json', 'utf8'));
const porPaquete = new Map();
for (const meta of Object.values(nodeMetas)) {
  const ruta = meta.id.split('node_modules/').at(-1);
  const paquete = meta.id.includes('node_modules/') ? ruta.split('/')[0] : 'código propio';
  for (const parte of Object.values(meta.moduleParts)) {
    const bytes = nodeParts[parte].renderedLength;
    porPaquete.set(paquete, (porPaquete.get(paquete) ?? 0) + bytes);
  }
}
for (const [paquete, bytes] of [...porPaquete].sort((a, b) => b[1] - a[1]).slice(0, 5)) {
  console.log(String(bytes).padStart(8), 'bytes', paquete);
}
