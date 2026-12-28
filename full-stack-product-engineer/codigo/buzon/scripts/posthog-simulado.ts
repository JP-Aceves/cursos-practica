import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { gunzipSync } from 'node:zlib';

// Un PostHog de mentira para probar sin cuenta: apunta los eventos que recibe y contesta lo mínimo.
// Hace de servidor de ingesta (`/i/v1/analytics/events` para posthog-node, `/e/` y `/i/v0/e/` para
// posthog-js) y de servidor de flags (`/flags/`). No valida nada: solo deja ver lo que sale.

export type Recibido = { ruta: string; evento: string; distinctId: string | null; propiedades: Record<string, unknown> };
export type Peticion = { metodo: string; ruta: string; cuerpo?: unknown };

export type Opciones = {
  // Lo que contesta `/flags/`: clave del flag y variante.
  flags?: Record<string, string | boolean>;
};

const aTexto = async (peticion: IncomingMessage): Promise<Buffer> => {
  const trozos: Buffer[] = [];
  for await (const trozo of peticion) trozos.push(trozo as Buffer);
  return Buffer.concat(trozos);
};

const esObjeto = (valor: unknown): valor is Record<string, unknown> => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

// posthog-js manda JSON, JSON en gzip o `data=<base64 del JSON>`: se prueban los tres.
function leerCuerpo(cuerpo: Buffer, url: URL): unknown {
  let bytes = cuerpo;
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = gunzipSync(bytes);
  let texto = bytes.toString('utf8');
  if (texto.startsWith('data=')) texto = Buffer.from(decodeURIComponent(texto.slice(5)), 'base64').toString('utf8');
  if (url.searchParams.get('compression') === 'base64') texto = Buffer.from(texto, 'base64').toString('utf8');
  return JSON.parse(texto);
}

function eventosDe(carga: unknown): Recibido[] {
  const lista = Array.isArray(carga) ? carga : esObjeto(carga) && Array.isArray(carga.batch) ? carga.batch : [carga];
  return lista.filter(esObjeto).flatMap((e) => {
    if (typeof e.event !== 'string') return [];
    const propiedades = esObjeto(e.properties) ? e.properties : {};
    const distinctId = typeof e.distinct_id === 'string' ? e.distinct_id : typeof propiedades.distinct_id === 'string' ? propiedades.distinct_id : null;
    return [{ ruta: '', evento: e.event, distinctId, propiedades: { ...propiedades, ...(esObjeto(e.options) ? { options: e.options } : {}) } }];
  });
}

export async function crearPosthogSimulado(opciones: Opciones = {}, puerto = 0) {
  const eventos: Recibido[] = [];
  const peticiones: Peticion[] = [];

  const servidor: Server = createServer(async (peticion, respuesta) => {
    const url = new URL(peticion.url ?? '/', 'http://localhost');
    const cuerpo = await aTexto(peticion);
    const registro: Peticion = { metodo: peticion.method ?? 'GET', ruta: url.pathname + url.search };
    if (!url.pathname.startsWith('/__')) peticiones.push(registro);
    const json = (estado: number, valor: unknown) => {
      respuesta.writeHead(estado, { 'content-type': 'application/json', 'access-control-allow-origin': '*' });
      respuesta.end(JSON.stringify(valor));
    };
    if (peticion.method === 'OPTIONS') return json(204, {});
    // Para mirar desde fuera (un navegador de pruebas) lo que ha llegado, y para empezar de cero.
    if (url.pathname === '/__estado') return json(200, { eventos, peticiones });
    if (url.pathname === '/__limpiar') {
      eventos.length = 0;
      peticiones.length = 0;
      return json(200, {});
    }

    if (url.pathname.startsWith('/flags')) {
      try {
        registro.cuerpo = leerCuerpo(cuerpo, url);
      } catch {
        // Un cuerpo que no se lee se queda sin `cuerpo`: la petición ya está apuntada.
      }
      const flags = opciones.flags ?? {};
      const detalle = Object.fromEntries(
        Object.entries(flags).map(([clave, valor], i) => [
          clave,
          { key: clave, enabled: valor !== false, variant: typeof valor === 'string' ? valor : null,
            reason: { code: 'condition_match', description: 'simulado' }, metadata: { id: i + 1, version: 1, payload: null } },
        ]),
      );
      return json(200, { flags: detalle, featureFlags: flags, featureFlagPayloads: {}, errorsWhileComputingFlags: false });
    }
    if (peticion.method === 'POST' && cuerpo.length > 0) {
      try {
        for (const e of eventosDe(leerCuerpo(cuerpo, url))) eventos.push({ ...e, ruta: url.pathname });
      } catch {
        // Un cuerpo que no es de eventos (config, grabaciones): se apunta la petición y nada más.
      }
    }
    // `results` es lo que espera posthog-node 6 de la ingesta v1; `status` lo que espera posthog-js.
    return json(200, { status: 1, results: {} });
  });

  await new Promise<void>((resolver) => servidor.listen(puerto, '0.0.0.0', resolver));
  const { port } = servidor.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    puerto: port,
    eventos,
    peticiones,
    limpiar() {
      eventos.length = 0;
      peticiones.length = 0;
    },
    cerrar: () => new Promise<void>((resolver) => servidor.close(() => resolver())),
  };
}

// `node scripts/posthog-simulado.ts 8099`: lo deja en marcha y escribe cada evento en una línea.
if (process.argv[1]?.endsWith('posthog-simulado.ts')) {
  const puerto = Number(process.argv[2] ?? 8099);
  const flags = process.argv[3] ? (JSON.parse(process.argv[3]) as Record<string, string | boolean>) : {};
  const simulado = await crearPosthogSimulado({ flags }, puerto);
  console.log(`PostHog simulado en ${simulado.url}`);
}
