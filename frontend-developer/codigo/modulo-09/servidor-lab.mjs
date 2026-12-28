// Servidor de laboratorio: sirve una carpeta con un retardo fijo por tipo de fichero.
// Uso: node servidor-lab.mjs <carpeta> <puerto> [html=50] [css=80] [js=80] [img=300] [cc=no-store]
// Los ficheros con «-nostore» en el nombre llevan siempre Cache-Control: no-store.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const [carpeta, puerto, ...opciones] = process.argv.slice(2);
const retardo = { html: 50, css: 80, js: 80, img: 300 };
let cacheControl = 'no-store';
for (const o of opciones) {
  const [clave, valor] = o.split('=');
  if (clave === 'cc') cacheControl = valor;
  else retardo[clave] = Number(valor);
}
const tipos = {
  '.html': ['text/html; charset=utf-8', 'html'],
  '.css': ['text/css', 'css'],
  '.js': ['text/javascript', 'js'],
  '.mjs': ['text/javascript', 'js'],
  '.jpg': ['image/jpeg', 'img'],
  '.webp': ['image/webp', 'img'],
  '.avif': ['image/avif', 'img'],
  '.woff2': ['font/woff2', 'img'],
};

createServer(async (peticion, respuesta) => {
  const ruta = new URL(peticion.url, 'http://x').pathname;
  const fichero = join(carpeta, normalize(ruta === '/' ? '/index.html' : ruta));
  const [tipo, clase] = tipos[extname(fichero)] ?? ['application/octet-stream', 'img'];
  try {
    const cuerpo = await readFile(fichero);
    const extra = fichero.includes('-lento') ? 600 : 0; // los ficheros con «-lento» en el nombre tardan 600 ms más
    await new Promise((r) => setTimeout(r, retardo[clase] + extra));
    respuesta.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': fichero.includes('-nostore') ? 'no-store' : cacheControl });
    respuesta.end(cuerpo);
  } catch {
    respuesta.writeHead(404).end('no existe');
  }
}).listen(Number(puerto), '127.0.0.1', () => console.log(`http://127.0.0.1:${puerto} (${carpeta})`));
