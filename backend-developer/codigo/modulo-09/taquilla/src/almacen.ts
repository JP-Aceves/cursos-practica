// Los datos viven en PostgreSQL. El SQL de Taquilla está en este archivo y en compra.ts.
import { SpanStatusCode, trace } from '@opentelemetry/api';
import pg from 'pg';
import { pool } from './db.ts';
import { problemas } from './errores.ts';
import type { DatosDeEvento } from './esquemas.ts';

// Un objeto as const y su unión: Node no ejecuta enum.
export const ESTADOS = ['publicado', 'cancelado'] as const;
export type Estado = (typeof ESTADOS)[number];

export type Evento = {
  id: number;
  nombre: string;
  lugar: string;
  ciudad: string;
  fecha: Date;
  aforo: number;
  precioCentimos: number;
  estado: Estado;
  vendidas: number;
  detalles: Record<string, unknown>;
};

// La base usa snake_case y la API camelCase: el alias lo resuelve en la propia consulta.
export const COLUMNAS_EVENTO = `id, nombre, lugar, ciudad, fecha, aforo,
  precio_centimos AS "precioCentimos", estado, vendidas, detalles`;

export async function buscarEvento(id: number): Promise<Evento | undefined> {
  const { rows } = await pool.query<Evento>(`SELECT ${COLUMNAS_EVENTO} FROM eventos WHERE id = $1`, [id]);
  return rows[0];
}

export async function crearEvento(d: DatosDeEvento): Promise<Evento> {
  const { rows } = await pool.query<Evento>(
    `INSERT INTO eventos (nombre, lugar, ciudad, fecha, aforo, precio_centimos, estado, detalles)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING ${COLUMNAS_EVENTO}`,
    [d.nombre, d.lugar, d.ciudad, d.fecha, d.aforo, d.precioCentimos, d.estado, JSON.stringify(d.detalles)],
  );
  return rows[0]!;
}

export async function reemplazarEvento(id: number, d: DatosDeEvento): Promise<Evento> {
  const { rows } = await pool.query<Evento>(
    `UPDATE eventos
     SET nombre = $2, lugar = $3, ciudad = $4, fecha = $5, aforo = $6,
         precio_centimos = $7, estado = $8, detalles = $9
     WHERE id = $1
     RETURNING ${COLUMNAS_EVENTO}`,
    [id, d.nombre, d.lugar, d.ciudad, d.fecha, d.aforo, d.precioCentimos, d.estado, JSON.stringify(d.detalles)],
  );
  if (!rows[0]) throw problemas.noEncontrado('No existe ese evento');
  return rows[0];
}

export async function borrarEvento(id: number): Promise<void> {
  try {
    const { rowCount } = await pool.query('DELETE FROM eventos WHERE id = $1', [id]);
    if (!rowCount) throw problemas.noEncontrado('No existe ese evento');
  } catch (err) {
    // Aquí la clave foránea no dice «referencia rota» (422) sino «tiene ventas» (409).
    if (err instanceof pg.DatabaseError && err.code === '23503') {
      throw problemas.conflicto('evento-con-ventas', 'El evento tiene entradas vendidas', 'Un evento con compras no se borra');
    }
    throw err;
  }
}

export type Filtros = { ciudad?: string; desde?: string; accesible?: 'true' };
export type PosicionDeCursor = { fecha: string; id: number };

// Pide limite + 1 filas: si llega la de más, hay otra página.
export async function listarEventos(
  filtros: Filtros,
  despuesDe: PosicionDeCursor | undefined,
  limite: number,
): Promise<{ items: Evento[]; hayMas: boolean }> {
  const condiciones: string[] = [];
  const valores: unknown[] = [];
  // El texto del SQL solo lleva marcadores ($1, $2…); los valores viajan aparte.
  const marcador = (valor: unknown) => `$${valores.push(valor)}`;

  if (filtros.ciudad) condiciones.push(`ciudad = ${marcador(filtros.ciudad)}`);
  if (filtros.desde) condiciones.push(`fecha >= ${marcador(filtros.desde)}`);
  if (filtros.accesible) {
    const buscado = marcador(JSON.stringify({ accesible: true }));
    condiciones.push(`detalles @> ${buscado}::jsonb`);
  }
  // El cursor: lo que viene después de (fecha, id), en el mismo orden del ORDER BY.
  if (despuesDe) {
    const fecha = marcador(despuesDe.fecha);
    const id = marcador(despuesDe.id);
    condiciones.push(`(fecha, id) > (${fecha}::timestamptz, ${id})`);
  }
  const donde = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

  // Span manual: el de la consulta cuelga de él y dice qué parte del trabajo de la petición es esta
  return trazar('taquilla.listar_eventos', { 'taquilla.limite': limite, 'taquilla.filtros': condiciones.length }, async () => {
    const { rows } = await pool.query<Evento>(
      `SELECT ${COLUMNAS_EVENTO} FROM eventos ${donde}
       ORDER BY fecha, id
       LIMIT ${marcador(limite + 1)}`,
      valores,
    );
    return { items: rows.slice(0, limite), hayMas: rows.length > limite };
  });
}

type Atributos = Record<string, number | string>;

// Abre un span, lo deja activo mientras corre el trabajo y lo cierra siempre.
function trazar<T>(
  nombre: string,
  attributes: Atributos,
  trabajo: () => Promise<T>,
): Promise<T> {
  const tracer = trace.getTracer('taquilla');
  return tracer.startActiveSpan(nombre, { attributes }, async (span) => {
    try {
      return await trabajo();
    } catch (err) {
      span.recordException(err as Error);
      const estado = { code: SpanStatusCode.ERROR, message: String(err) };
      span.setStatus(estado);
      throw err;
    } finally {
      span.end();
    }
  });
}
