import { createReadStream } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';
import { CuerpoDemasiadoGrande, leerCuerpo } from '#lib/cuerpo.ts';
import { anadirNota, leerNotas, resumir, TextoInvalido, validarTexto } from '#lib/notas.ts';

function responderJSON(res: ServerResponse, estado: number, cuerpo: unknown) {
  res.writeHead(estado, { 'content-type': 'application/json' });
  res.end(JSON.stringify(cuerpo));
}

export function crearManejador(rutaDatos: string) {
  return async function manejador(req: IncomingMessage, res: ServerResponse) {
    try {
      const { pathname } = new URL(req.url ?? '/', 'http://localhost');
      const partes = pathname.split('/').filter(Boolean); // '/notas/abc' -> ['notas', 'abc']

      if (req.method === 'GET' && pathname === '/notas') {
        const notas = await leerNotas(rutaDatos);
        return responderJSON(res, 200, notas.map((n) => ({ id: n.id, resumen: resumir(n.texto) })));
      }

      if (req.method === 'GET' && partes[0] === 'notas' && partes.length === 2) {
        const nota = (await leerNotas(rutaDatos)).find((n) => n.id === partes[1]);
        return nota ? responderJSON(res, 200, nota) : responderJSON(res, 404, { error: 'no existe esa nota' });
      }

      if (req.method === 'POST' && pathname === '/notas') {
        let datos: unknown;
        try {
          datos = JSON.parse((await leerCuerpo(req)).toString('utf8'));
        } catch (error) {
          if (error instanceof CuerpoDemasiadoGrande) {
            res.setHeader('connection', 'close');
            return responderJSON(res, 413, { error: 'el cuerpo pasa de 1 MB' });
          }
          return responderJSON(res, 400, { error: 'el cuerpo no es JSON' });
        }
        const texto = validarTexto(typeof datos === 'object' && datos !== null && 'texto' in datos ? datos.texto : undefined);
        return responderJSON(res, 201, await anadirNota(rutaDatos, texto));
      }

      if (req.method === 'GET' && pathname === '/export') {
        res.writeHead(200, { 'content-type': 'application/gzip' });
        return await pipeline(createReadStream(rutaDatos), createGzip(), res);
      }

      responderJSON(res, 404, { error: 'ruta desconocida' });
    } catch (error) {
      if (error instanceof TextoInvalido) return responderJSON(res, 400, { error: error.message });
      console.error(error);
      if (!res.headersSent) res.writeHead(500);
      if (!res.destroyed) res.end();
    }
  };
}
