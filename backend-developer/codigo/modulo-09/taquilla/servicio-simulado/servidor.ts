// Servicio externo de mentira para probar timeouts y reintentos.
// GET /cotizar responde tras LATENCIA_MS y falla con probabilidad FALLO (0 a 1).
// POST /config?fallo=0.5&latencia=300 los cambia en caliente; GET /contador dice cuántas peticiones han llegado.
import { createServer } from 'node:http';

let fallo = Number(process.env.FALLO ?? 0);
let latencia = Number(process.env.LATENCIA_MS ?? 20);
let recibidas = 0;

const servidor = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://externo');
  if (url.pathname === '/config' && req.method === 'POST') {
    fallo = Number(url.searchParams.get('fallo') ?? fallo);
    latencia = Number(url.searchParams.get('latencia') ?? latencia);
    if (url.searchParams.has('reiniciar')) recibidas = 0;
    res.end(JSON.stringify({ fallo, latencia, recibidas }));
    return;
  }
  if (url.pathname === '/contador') {
    res.end(JSON.stringify({ recibidas }));
    return;
  }
  if (url.pathname === '/cotizar') {
    recibidas += 1;
    setTimeout(() => {
      const falla = Math.random() < fallo;
      res.statusCode = falla ? 503 : 200;
      res.end(JSON.stringify(falla ? { error: 'ocupado' } : { cotizacion: 42 }));
    }, latencia);
    return;
  }
  res.statusCode = 404;
  res.end('{}');
});
servidor.listen(Number(process.env.PORT ?? 4000));
process.once('SIGTERM', () => servidor.close(() => process.exit(0)));
