// API de práctica del curso Frontend Developer: libros en memoria, sin dependencias.
// Uso: node servidor.mjs [--puerto=3000] [--retardo=0] [--aleatorio=0] [--fallos=0]
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const opciones = Object.fromEntries(
  process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')),
);
const PUERTO = Number(opciones.puerto ?? 3000);
const RETARDO = Number(opciones.retardo ?? 0); // ms fijos antes de responder
const ALEATORIO = Number(opciones.aleatorio ?? 0); // ms máximos, al azar
const FALLOS = Number(opciones.fallos ?? 0); // probabilidad de 500, de 0 a 1
const ORIGEN = 'http://localhost:5173';
const ESTADOS = ['por-leer', 'leyendo', 'leido'];

/** @type {Map<string, {id: string, titulo: string, autor: string, estado: string, paginas: number, favorito: boolean}>} */
const libros = new Map();
const semilla = [
  ['Walden', 'Henry David Thoreau', 'leido', 352, true],
  ['Rayuela', 'Julio Cortázar', 'leyendo', 600, false],
  ['El Aleph', 'Jorge Luis Borges', 'por-leer', 192, false],
  ['Pedro Páramo', 'Juan Rulfo', 'leido', 128, false],
  ['La metamorfosis', 'Franz Kafka', 'por-leer', 96, true],
];
function restaurar() {
  libros.clear();
  for (const [titulo, autor, estado, paginas, favorito] of semilla) {
    const id = randomUUID();
    libros.set(id, { id, titulo, autor, estado, paginas, favorito });
  }
}
restaurar();

function responder(res, estado, cuerpo) {
  res.writeHead(estado, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': ORIGEN,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(cuerpo === undefined ? '' : JSON.stringify(cuerpo));
}

async function leerJson(req) {
  let texto = '';
  for await (const trozo of req) texto += trozo;
  try {
    return JSON.parse(texto || '{}');
  } catch {
    return null;
  }
}

function validar(datos, parcial) {
  const errores = {};
  if (!parcial || 'titulo' in datos) {
    if (typeof datos.titulo !== 'string' || datos.titulo.trim() === '') errores.titulo = 'El título es obligatorio';
  }
  if (!parcial || 'autor' in datos) {
    if (typeof datos.autor !== 'string' || datos.autor.trim() === '') errores.autor = 'El autor es obligatorio';
  }
  if ('estado' in datos && !ESTADOS.includes(datos.estado)) errores.estado = 'Estado no válido';
  if ('paginas' in datos && !(Number.isInteger(datos.paginas) && datos.paginas > 0)) {
    errores.paginas = 'Las páginas son un entero mayor que 0';
  }
  return errores;
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PUERTO}`);
  const partes = url.pathname.split('/').filter(Boolean);
  const inicio = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.url} ${res.statusCode} ${Date.now() - inicio} ms`);
  });

  if (req.method === 'OPTIONS') return responder(res, 204);
  await esperar(RETARDO + Math.random() * ALEATORIO);
  if (partes[0] === 'libros' && Math.random() < FALLOS) {
    return responder(res, 500, { error: 'Fallo simulado' });
  }

  if (url.pathname === '/reiniciar' && req.method === 'POST') {
    restaurar();
    return responder(res, 204);
  }
  if (partes[0] !== 'libros') return responder(res, 404, { error: 'No existe' });

  const id = partes[1];
  if (!id && req.method === 'GET') {
    const estado = url.searchParams.get('estado');
    const lista = [...libros.values()].filter((l) => !estado || l.estado === estado);
    return responder(res, 200, lista);
  }
  if (!id && req.method === 'POST') {
    const datos = await leerJson(req);
    if (datos === null) return responder(res, 400, { error: 'JSON no válido' });
    const errores = validar(datos, false);
    if (Object.keys(errores).length > 0) return responder(res, 422, { errores });
    const nuevo = {
      id: randomUUID(),
      titulo: datos.titulo.trim(),
      autor: datos.autor.trim(),
      estado: datos.estado ?? 'por-leer',
      paginas: datos.paginas ?? 100,
      favorito: false,
    };
    libros.set(nuevo.id, nuevo);
    return responder(res, 201, nuevo);
  }
  const actual = id ? libros.get(id) : undefined;
  if (id && !actual) return responder(res, 404, { error: 'No existe ese libro' });
  if (actual && req.method === 'GET') return responder(res, 200, actual);
  if (actual && req.method === 'PATCH') {
    const datos = await leerJson(req);
    if (datos === null) return responder(res, 400, { error: 'JSON no válido' });
    const errores = validar(datos, true);
    if (Object.keys(errores).length > 0) return responder(res, 422, { errores });
    const { titulo, autor, estado, paginas, favorito } = datos;
    const cambios = Object.fromEntries(
      Object.entries({ titulo, autor, estado, paginas, favorito }).filter(([, v]) => v !== undefined),
    );
    const editado = { ...actual, ...cambios };
    libros.set(actual.id, editado);
    return responder(res, 200, editado);
  }
  if (actual && req.method === 'DELETE') {
    libros.delete(actual.id);
    return responder(res, 204);
  }
  return responder(res, 405, { error: 'Método no permitido' });
}).listen(PUERTO, () => {
  console.log(`API de práctica en http://localhost:${PUERTO} (retardo ${RETARDO} ms, aleatorio hasta ${ALEATORIO} ms, fallos ${FALLOS})`);
});
