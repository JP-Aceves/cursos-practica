// Datos en memoria: PostgreSQL llega en el módulo 04.
import { randomUUID } from 'node:crypto';
import { problemas } from './errores.ts';
import type { DatosDeEvento, NuevaCompra } from './esquemas.ts';

// Una lista as const y su unión: Node no ejecuta enum.
export const ESTADOS = ['publicado', 'cancelado'] as const;
export type Estado = (typeof ESTADOS)[number];

export type Evento = {
  id: number;
  nombre: string;
  lugar: string;
  fecha: string;
  aforo: number;
  precioCentimos: number;
  estado: Estado;
  vendidas: number;
};

export type Compra = {
  id: string;
  eventoId: number;
  cantidad: number;
  email: string;
  totalCentimos: number;
  creadaEn: string;
};

const semilla = [
  ['Concierto de otoño', 'Sala Norte', '2026-12-05T20:00:00Z', 200, 2500],
  ['Teatro: La tempestad', 'Teatro Principal', '2026-12-12T19:30:00Z', 150, 1800],
  ['Charla de cocina', 'Mercado Central', '2026-12-19T11:00:00Z', 40, 0],
  ['Festival de jazz', 'Parque Sur', '2027-01-09T18:00:00Z', 500, 3900],
  ['Cine al aire libre', 'Plaza Mayor', '2027-01-16T21:00:00Z', 120, 900],
] as const;

export const eventos: Evento[] = semilla.map(
  ([nombre, lugar, fecha, aforo, precioCentimos], i) => ({
    id: i + 1,
    nombre,
    lugar,
    fecha,
    aforo,
    precioCentimos,
    estado: 'publicado',
    vendidas: 0,
  }),
);

const compras = new Map<string, Compra>();
let siguienteId = eventos.length + 1;

// Simula lo que tardaría una base de datos en contestar (0 = sin espera).
const LATENCIA_MS = Number(process.env.LATENCIA_MS ?? 0);
const esperar = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

// Es async para parecerse a una base de datos de verdad, que siempre espera.
export async function buscarEvento(id: number): Promise<Evento | undefined> {
  return eventos.find((e) => e.id === id);
}

// Pide limite + 1 filas: si llega la de más, hay otra página.
export async function listarEventos(despuesDe: number, limite: number) {
  const filas = eventos.filter((e) => e.id > despuesDe).slice(0, limite + 1);
  return { items: filas.slice(0, limite), hayMas: filas.length > limite };
}

export async function crearEvento(datos: DatosDeEvento): Promise<Evento> {
  const evento: Evento = { id: siguienteId++, ...datos, vendidas: 0 };
  eventos.push(evento);
  return evento;
}

export async function reemplazarEvento(
  id: number,
  datos: DatosDeEvento,
): Promise<Evento> {
  const evento = await buscarEvento(id);
  if (!evento) throw problemas.noEncontrado('No existe ese evento');
  if (datos.aforo < evento.vendidas) {
    throw problemas.conflicto(
      'aforo-menor-que-vendidas',
      'El aforo no puede bajar de lo vendido',
      `Hay ${evento.vendidas} entradas vendidas`,
    );
  }
  Object.assign(evento, datos);
  return evento;
}

export async function borrarEvento(id: number): Promise<void> {
  const posicion = eventos.findIndex((e) => e.id === id);
  if (posicion === -1) throw problemas.noEncontrado('No existe ese evento');
  const evento = eventos[posicion]!;
  if (evento.vendidas > 0) {
    throw problemas.conflicto(
      'evento-con-ventas',
      'El evento tiene entradas vendidas',
      `Hay ${evento.vendidas} entradas vendidas`,
    );
  }
  eventos.splice(posicion, 1);
}

export async function buscarCompra(id: string): Promise<Compra | undefined> {
  return compras.get(id);
}

// Sin ningún await entre comprobar y guardar: en un solo hilo nadie se cuela.
// Con una base de datos esto deja de ser verdad (módulo 04).
export async function comprarEntradas(datos: NuevaCompra): Promise<Compra> {
  if (LATENCIA_MS > 0) await esperar(LATENCIA_MS);
  const evento = eventos.find((e) => e.id === datos.eventoId);
  if (!evento) {
    throw problemas.validacion([
      { pointer: '#/eventoId', detail: 'No existe ese evento' },
    ]);
  }
  if (evento.estado === 'cancelado') {
    throw problemas.conflicto(
      'evento-cancelado',
      'El evento está cancelado',
      'No se venden entradas de un evento cancelado',
    );
  }
  const quedan = evento.aforo - evento.vendidas;
  if (datos.cantidad > quedan) {
    throw problemas.conflicto(
      'sin-entradas',
      'No quedan entradas suficientes',
      `Quedan ${quedan}`,
    );
  }
  evento.vendidas += datos.cantidad;
  const compra: Compra = {
    id: randomUUID(),
    ...datos,
    totalCentimos: datos.cantidad * evento.precioCentimos,
    creadaEn: new Date().toISOString(),
  };
  compras.set(compra.id, compra);
  return compra;
}
