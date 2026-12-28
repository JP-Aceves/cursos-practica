// API de Senda. Sin dependencias: node servidor.mjs   (Node 22 o posterior)
import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';

const PUERTO = Number(process.env.PUERTO ?? 8080);
const RUTAS = [
  { id: 1, nombre: 'Laguna Negra', km: 8.4, desnivel: 320, dificultad: 'media', aviso: null },
  { id: 2, nombre: 'Hayedo de la Umbría', km: 5.2, desnivel: 140, dificultad: 'facil', aviso: null },
  { id: 3, nombre: 'Cresta del Alba', km: 14.6, desnivel: 1180, dificultad: 'dura', aviso: 'Nieve por encima de 1.900 m' },
  { id: 4, nombre: 'Molinos del río', km: 6.0, desnivel: 60, dificultad: 'facil', aviso: null },
  { id: 5, nombre: 'Collado de los Vientos', km: 11.3, desnivel: 740, dificultad: 'media', aviso: null },
  { id: 6, nombre: 'Paso de la Cabra', km: 9.8, desnivel: 910, dificultad: 'dura', aviso: 'Puente cortado' },
];
const CLIENTE = { id: 'senda-app', retorno: 'es.senda.app:/vuelta' };
const codigos = new Map(), accesos = new Map(), refrescos = new Map(), salidas = new Map();
let fallo = null;                       // lo pone /_prueba/fallo para ensayar

const sha = (t) => createHash('sha256').update(t).digest('base64url');
const nuevo = () => randomBytes(32).toString('base64url');

function json(res, estado, cuerpo, cabeceras = {}) {
  res.writeHead(estado, { 'content-type': estado < 400 ? 'application/json' : 'application/problem+json', ...cabeceras });
  res.end(cuerpo === undefined ? undefined : JSON.stringify(cuerpo));
}
const problema = (res, estado, titulo) => json(res, estado, { title: titulo, status: estado });

async function leer(req) {
  let t = '';
  for await (const trozo of req) t += trozo;
  return t;
}

function fichas(quien) {
  const acceso = nuevo(), refresco = nuevo();
  accesos.set(acceso, { quien, caduca: Date.now() + Number(process.env.VIDA ?? 600) * 1000 });
  refrescos.set(refresco, quien);
  return { access_token: acceso, refresh_token: refresco, token_type: 'Bearer', expires_in: Number(process.env.VIDA ?? 600) };
}

function canjear(res, d) {
  if (d.get('grant_type') === 'refresh_token') {
    const quien = refrescos.get(d.get('refresh_token'));
    if (!quien) return problema(res, 400, 'invalid_grant');
    refrescos.delete(d.get('refresh_token'));          // de un solo uso: rota
    return json(res, 200, fichas(quien));
  }
  const c = codigos.get(d.get('code'));
  codigos.delete(d.get('code'));
  if (!c || c.reto !== sha(d.get('code_verifier') ?? '')) return problema(res, 400, 'invalid_grant');
  return json(res, 200, fichas(c.quien));
}

export const servidor = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://senda');
  const q = url.searchParams;
  if (url.pathname === '/_prueba/fallo') { fallo = q.get('tipo'); return json(res, 200, { fallo }); }
  if (fallo === '500') return problema(res, 500, 'Algo se ha roto');
  if (fallo === 'html') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<h1>Portal de la cafetería</h1>'); }
  if (fallo === 'lento') await new Promise((r) => setTimeout(r, 5000));

  if (req.method === 'GET' && url.pathname === '/rutas') {
    const desde = Number(q.get('despues') ?? 0), cuantas = Math.min(Number(q.get('cuantas') ?? 20), 50);
    const pagina = RUTAS.filter((r) => r.id > desde).slice(0, cuantas);
    const cuerpo = { rutas: pagina, siguiente: pagina.at(-1)?.id < RUTAS.at(-1).id ? pagina.at(-1).id : null };
    const etag = `"${sha(JSON.stringify(cuerpo)).slice(0, 12)}"`;
    if (req.headers['if-none-match'] === etag) return json(res, 304, undefined, { etag });
    return json(res, 200, cuerpo, { etag, 'cache-control': 'no-cache' });
  }
  if (url.pathname === '/entrar') {                    // la página de inicio de sesión
    if (q.get('client_id') !== CLIENTE.id || q.get('redirect_uri') !== CLIENTE.retorno)
      return problema(res, 400, 'cliente o retorno desconocidos');
    if (q.get('code_challenge_method') !== 'S256') return problema(res, 400, 'falta PKCE con S256');
    const codigo = nuevo();
    codigos.set(codigo, { reto: q.get('code_challenge'), quien: 'ada' });
    res.writeHead(302, { location: `${CLIENTE.retorno}?code=${codigo}&state=${encodeURIComponent(q.get('state') ?? '')}` });
    return res.end();
  }
  if (req.method === 'POST' && url.pathname === '/token') return canjear(res, new URLSearchParams(await leer(req)));

  const acceso = accesos.get((req.headers.authorization ?? '').replace('Bearer ', ''));
  if (!acceso || acceso.caduca < Date.now()) return problema(res, 401, 'Sin sesión');
  const mias = salidas.get(acceso.quien) ?? salidas.set(acceso.quien, new Map()).get(acceso.quien);
  if (req.method === 'GET' && url.pathname === '/salidas') return json(res, 200, [...mias.values()]);
  const m = url.pathname.match(/^\/salidas\/([\w-]{8,64})$/);
  if (req.method === 'PUT' && m) {                      // el identificador lo pone el móvil
    const cuerpo = JSON.parse(await leer(req));
    if (!RUTAS.some((r) => r.id === cuerpo.ruta)) return problema(res, 422, 'Esa ruta no existe');
    const estado = mias.has(m[1]) ? 200 : 201;
    mias.set(m[1], { id: m[1], ruta: cuerpo.ruta, minutos: cuerpo.minutos });
    return json(res, estado, mias.get(m[1]));
  }
  problema(res, 404, 'No existe');
});

if (process.argv[1]?.endsWith('servidor.mjs')) servidor.listen(PUERTO, () => console.log(`Senda en http://localhost:${PUERTO}`));
