import pg from 'pg';

// SQLSTATE de https://www.postgresql.org/docs/18/errcodes-appendix.html
const UNICO = '23505';
const CLAVE_FORANEA = '23503';
const COMPROBACION = '23514';
const NO_SERIALIZABLE = '40001';
const INTERBLOQUEO = '40P01';

export type Traduccion = { status: number; tipo: string; titulo: string; detalle?: string };

// Nunca se copia err.message ni err.detail a la respuesta: llevan nombres de tablas y valores.
export function traducirErrorSql(err: unknown): Traduccion | undefined {
  if (!(err instanceof pg.DatabaseError)) return undefined;
  switch (err.code) {
    case UNICO:
      return {
        status: 409,
        tipo: 'ya-existe',
        titulo: 'Ya existe un registro igual',
        detalle: 'Un valor que debe ser único ya está en uso',
      };
    case CLAVE_FORANEA:
      return {
        status: 422,
        tipo: 'referencia-no-valida',
        titulo: 'Lo que referencias no existe',
        detalle: 'Un identificador del cuerpo no apunta a nada',
      };
    case COMPROBACION:
      if (err.constraint === 'eventos_vendidas_dentro_del_aforo') {
        return {
          status: 409,
          tipo: 'aforo-menor-que-vendidas',
          titulo: 'El aforo no puede bajar de lo vendido',
          detalle: 'Ya hay más entradas vendidas que el aforo nuevo',
        };
      }
      return { status: 422, tipo: 'valor-fuera-de-rango', titulo: 'Un valor no cumple las reglas de la base' };
    case NO_SERIALIZABLE:
    case INTERBLOQUEO:
      return {
        status: 503,
        tipo: 'reintentar',
        titulo: 'Demasiadas peticiones a la vez sobre lo mismo',
        detalle: 'Repite la petición',
      };
    default:
      return undefined;
  }
}
