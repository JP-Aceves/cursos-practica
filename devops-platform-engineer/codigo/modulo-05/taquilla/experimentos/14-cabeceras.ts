// Las cabeceras de una API con y sin Helmet. Se ejecuta sola: abre dos servidores y los consulta.
import express from 'express';
import helmet from 'helmet';
import type { AddressInfo } from 'node:net';

async function cabeceras(conHelmet: boolean) {
  const app = express();
  if (conHelmet) app.use(helmet());
  app.get('/health', (_req, res) => void res.json({ estado: 'ok' }));
  const servidor = app.listen(0);
  const { port } = servidor.address() as AddressInfo;
  const res = await fetch(`http://localhost:${port}/health`);
  servidor.close();
  return new Map(res.headers);
}

const corto = (n: string, v: string) => (n === 'content-security-policy' ? `${v.split(';')[0]}; … (política larga)` : v);
const antes = await cabeceras(false);
const despues = await cabeceras(true);
for (const [nombre, valor] of despues) {
  if (!antes.has(nombre)) console.log(`+ ${nombre}: ${corto(nombre, valor)}`);
}
for (const nombre of antes.keys()) if (!despues.has(nombre)) console.log(`- ${nombre}: ${antes.get(nombre)}`);
