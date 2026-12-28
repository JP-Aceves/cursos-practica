// lab.mjs · Node 26, sin dependencias. Arranca con: node lab.mjs
// Es un laboratorio para ver HTTP con curl, no código de producción.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';

const FRONT = 'http://localhost:5173';            // único origen con permiso CORS
const productos = new Map([[1, { id: 1, nombre: 'Teclado', precio: 4990 }]]);
let siguienteId = 100;
let peticionesLimitadas = 0;                      // contador de GET /limitado

const etagDe = (p) =>
  `"${createHash('sha256').update(JSON.stringify(p)).digest('hex').slice(0, 16)}"`;

const json = (res, estado, cuerpo, cabeceras = {}) =>
  res.writeHead(estado, { 'Content-Type': 'application/json', ...cabeceras })
     .end(JSON.stringify(cuerpo));

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (req.headers.origin === FRONT) res.setHeader('Access-Control-Allow-Origin', FRONT);
  res.setHeader('Vary', 'Origin');

  if (req.method === 'OPTIONS') {                 // respuesta al preflight
    return res.writeHead(204, {
      'Access-Control-Allow-Methods': 'GET, POST, PUT',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '600',
    }).end();
  }

  let texto = '';
  for await (const trozo of req) texto += trozo;
  let datos = {};
  try { datos = texto ? JSON.parse(texto) : {}; }
  catch { return json(res, 400, { error: 'JSON mal formado' }); }
  const ruta = pathname.match(/^\/productos\/(\d+)$/);
  const id = ruta && Number(ruta[1]);

  if (req.method === 'GET' && ruta) {
    const p = productos.get(id);
    if (!p) return res.writeHead(404).end();
    const etag = etagDe(p);
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'private, no-cache');   // guarda, pero revalida
    if (req.headers['if-none-match'] === etag) return res.writeHead(304).end();
    return json(res, 200, p);
  }
  if (req.method === 'GET' && pathname === '/productos') {
    return json(res, 200, [...productos.values()]);
  }
  if (req.method === 'QUERY' && pathname === '/productos') {   // seguro e idempotente, con cuerpo
    const tope = datos.maxPrecio ?? Infinity;
    return json(res, 200, [...productos.values()].filter((p) => p.precio <= tope));
  }
  if (req.method === 'PUT' && ruta) {             // idempotente: mismo estado final
    productos.set(id, { id, ...datos });
    return res.writeHead(204).end();
  }
  if (req.method === 'POST' && pathname === '/productos') {   // no idempotente
    if (typeof datos.nombre !== 'string' || !Number.isInteger(datos.precio)) {
      return json(res, 422, { error: 'nombre (texto) y precio (céntimos enteros) obligatorios' });
    }
    if (datos.codigo && [...productos.values()].some((p) => p.codigo === datos.codigo)) {
      return json(res, 409, { error: 'ya existe un producto con ese código' });
    }
    const nuevo = { id: siguienteId++, ...datos };
    productos.set(nuevo.id, nuevo);
    return res.writeHead(201, { Location: `/productos/${nuevo.id}` }).end();
  }
  if (req.method === 'GET' && pathname === '/admin') {
    const cred = req.headers.authorization;
    if (!cred) return json(res, 401, { error: 'falta identificarse' }, { 'WWW-Authenticate': 'Bearer' });
    if (cred !== 'Bearer admin') return json(res, 403, { error: 'identificado, pero sin permiso' });
    return json(res, 200, { panel: 'solo para admin' });
  }
  if (req.method === 'GET' && pathname === '/limitado') {
    peticionesLimitadas += 1;
    if (peticionesLimitadas > 3) {
      return json(res, 429, { error: 'demasiadas peticiones' }, { 'Retry-After': '60' });
    }
    return json(res, 200, { intento: peticionesLimitadas });
  }
  if (req.method === 'POST' && pathname === '/login') {
    res.setHeader('Set-Cookie', 'sid=demo-123; Path=/; HttpOnly; SameSite=Lax; Max-Age=3600');
    return res.writeHead(204).end();
  }
  res.writeHead(404).end();
}).listen(3000, () => console.log('Lab en http://localhost:3000'));
