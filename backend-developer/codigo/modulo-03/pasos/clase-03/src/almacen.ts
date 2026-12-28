// Datos en memoria: PostgreSQL llega en el módulo 04.
import { problemas } from './errores.ts';
import type { DatosDeEvento } from './esquemas.ts';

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

let siguienteId = eventos.length + 1;

// Es async para parecerse a una base de datos de verdad, que siempre espera.
export async function buscarEvento(id: number): Promise<Evento | undefined> {
  return eventos.find((e) => e.id === id);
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
  Object.assign(evento, datos);
  return evento;
}

export async function borrarEvento(id: number): Promise<void> {
  const posicion = eventos.findIndex((e) => e.id === id);
  if (posicion === -1) throw problemas.noEncontrado('No existe ese evento');
  eventos.splice(posicion, 1);
}
