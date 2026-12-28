import http from 'node:http';
import zlib from 'node:zlib';
http.createServer((req, res) => {
  const trozos = [];
  req.on('data', (t) => trozos.push(t));
  req.on('end', () => {
    let cuerpo = Buffer.concat(trozos);
    try { cuerpo = zlib.gunzipSync(cuerpo); } catch {}
    const lineas = cuerpo.toString('utf8').split('\n').filter(Boolean);
    const tipos = lineas.map((l) => { try { const o = JSON.parse(l); return o.type ?? (o.exception ? 'EVENTO' : Object.keys(o).slice(0,3).join(',')); } catch { return '?'; } });
    console.log('RECIBIDO', req.method, req.url, 'tipos:', tipos.join(' | '));
    for (const l of lineas) { try { const o = JSON.parse(l); if (o.exception) console.log('  excepción:', JSON.stringify(o.exception.values?.[0]?.value), '| entorno:', o.environment, '| usuario:', JSON.stringify(o.user ?? null), '| request.url:', o.request?.url); } catch {} }
    res.writeHead(200, { 'content-type': 'application/json' }); res.end('{}');
  });
}).listen(9999, '127.0.0.1', () => console.log('receptor en 9999'));
