// La compra de entradas, con cuatro maneras de decidir quién se queda con la última.
// En producción solo vale 'bloqueo'; las demás existen para medir el fallo en el laboratorio.
import { createHash } from 'node:crypto';
import pg from 'pg';
import type { PoolClient } from 'pg';
import { pool } from './db.ts';
import { enTransaccion } from './transaccion.ts';
import type { Nivel } from './transaccion.ts';
import { ErrorHttp, problemas } from './errores.ts';
import type { NuevaCompra } from './esquemas.ts';
import type { UsuarioSesion } from './auth/sesiones.ts';
import { conReintento } from './reintento.ts';

export type Compra = {
  id: string;
  usuarioId: string;
  eventoId: number;
  cantidad: number;
  email: string;
  totalCentimos: number;
  creadaEn: Date;
};

export const COLUMNAS_COMPRA = `id, usuario_id AS "usuarioId", evento_id AS "eventoId", cantidad, email,
  total_centimos AS "totalCentimos", creada_en AS "creadaEn"`;

type Fila = { aforo: number; vendidas: number; precioCentimos: number; estado: string };

const COLUMNAS_FILA = 'aforo, vendidas, precio_centimos AS "precioCentimos", estado';

// Convierte lo que se ha leído del evento en el error que toca, o lo deja pasar.
function comprobar(evento: Fila | undefined, cantidad: number): Fila {
  if (!evento) throw problemas.validacion([{ pointer: '#/eventoId', detail: 'No existe ese evento' }]);
  if (evento.estado === 'cancelado') {
    throw problemas.conflicto('evento-cancelado', 'El evento está cancelado', 'No se venden entradas de un evento cancelado');
  }
  const quedan = evento.aforo - evento.vendidas;
  if (cantidad > quedan) {
    throw problemas.conflicto('sin-entradas', 'No quedan entradas suficientes', `Quedan ${quedan}`);
  }
  return evento;
}

// Lo que se guarda: lo que pidió el cliente más lo que pone el servidor (dueño y correo por defecto).
type DatosDeCompra = Omit<NuevaCompra, 'email'> & { email: string; usuarioId: string };

async function guardarCompra(
  c: PoolClient,
  d: DatosDeCompra,
  clave: string,
  huella: string,
  precio: number,
) {
  const { rows } = await c.query<Compra>(
    `INSERT INTO compras (usuario_id, evento_id, cantidad, email, total_centimos, clave, huella)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${COLUMNAS_COMPRA}`,
    [d.usuarioId, d.eventoId, d.cantidad, d.email, d.cantidad * precio, clave, huella],
  );
  return rows[0]!;
}

type Estrategia = (
  c: PoolClient,
  d: DatosDeCompra,
  clave: string,
  huella: string,
) => Promise<Compra>;

const LEER_EVENTO = `SELECT ${COLUMNAS_FILA} FROM eventos WHERE id = $1`;
const SUMAR_VENDIDAS = 'UPDATE eventos SET vendidas = vendidas + $2 WHERE id = $1';

// MAL: lee, decide en JavaScript y escribe.
// Dos compras a la vez leen lo mismo y las dos venden.
const ingenua: Estrategia = async (c, d, clave, huella) => {
  const { rows } = await c.query<Fila>(LEER_EVENTO, [d.eventoId]);
  const evento = comprobar(rows[0], d.cantidad);
  const nuevas = evento.vendidas + d.cantidad;
  await c.query('UPDATE eventos SET vendidas = $1 WHERE id = $2', [nuevas, d.eventoId]);
  return guardarCompra(c, d, clave, huella, evento.precioCentimos);
};

// Una sola sentencia: la condición va en el WHERE
// y la base la evalúa sobre la fila ya actualizada.
const atomica: Estrategia = async (c, d, clave, huella) => {
  const { rows } = await c.query<{ precioCentimos: number }>(
    `UPDATE eventos SET vendidas = vendidas + $2
     WHERE id = $1 AND estado = 'publicado' AND vendidas + $2 <= aforo
     RETURNING precio_centimos AS "precioCentimos"`,
    [d.eventoId, d.cantidad],
  );
  if (!rows[0]) {
    // No se pudo: otra consulta dice por qué, para contestar con el error correcto.
    const motivo = await c.query<Fila>(LEER_EVENTO, [d.eventoId]);
    comprobar(motivo.rows[0], d.cantidad);
    throw new Error('la compra no entró y no se sabe por qué');
  }
  return guardarCompra(c, d, clave, huella, rows[0].precioCentimos);
};

// Bloquea la fila antes de decidir: la segunda compra espera
// en el FOR UPDATE hasta que la primera acabe.
const bloqueo: Estrategia = async (c, d, clave, huella) => {
  const { rows } = await c.query<Fila>(`${LEER_EVENTO} FOR UPDATE`, [d.eventoId]);
  const evento = comprobar(rows[0], d.cantidad);
  await c.query(SUMAR_VENDIDAS, [d.eventoId, d.cantidad]);
  return guardarCompra(c, d, clave, huella, evento.precioCentimos);
};

export const ESTRATEGIAS = ['ingenua', 'atomica', 'bloqueo', 'serializable'] as const;
export type NombreDeEstrategia = (typeof ESTRATEGIAS)[number];

// La misma lógica ingenua, pero en SERIALIZABLE:
// la base aborta con 40001 y conReintento repite.
type Plan = { fn: Estrategia; nivel: Nivel };
const porEstrategia: Record<NombreDeEstrategia, Plan> = {
  ingenua: { fn: ingenua, nivel: 'READ COMMITTED' },
  atomica: { fn: atomica, nivel: 'READ COMMITTED' },
  bloqueo: { fn: bloqueo, nivel: 'READ COMMITTED' },
  serializable: { fn: ingenua, nivel: 'SERIALIZABLE' },
};

const elegida = (process.env.ESTRATEGIA_COMPRA ?? 'bloqueo') as NombreDeEstrategia;

type Resultado = { compra: Compra; repetida: boolean };

export async function comprarEntradas(pedido: NuevaCompra, clave: string, usuario: Pick<UsuarioSesion, 'id' | 'email'>): Promise<Resultado> {
  const huella = createHash('sha256').update(JSON.stringify(pedido)).digest('hex');
  const d: DatosDeCompra = { ...pedido, email: pedido.email ?? usuario.email, usuarioId: usuario.id };
  const { fn, nivel } = porEstrategia[elegida];
  try {
    const compra = await conReintento(() =>
      enTransaccion((c) => fn(c, d, clave, huella), nivel),
    );
    return { compra, repetida: false };
  } catch (err) {
    // UNIQUE (usuario_id, clave) saltó: esa compra ya existe, y se devuelve la misma.
    const esClaveRepetida =
      err instanceof pg.DatabaseError && err.constraint === 'compras_usuario_clave_unica';
    if (esClaveRepetida) return repetirCompra(usuario.id, clave, huella);
    throw err;
  }
}

async function repetirCompra(usuarioId: string, clave: string, huella: string): Promise<Resultado> {
  const { rows } = await pool.query<Compra & { huella: string }>(
    `SELECT ${COLUMNAS_COMPRA}, huella FROM compras WHERE usuario_id = $1 AND clave = $2`,
    [usuarioId, clave],
  );
  const previa = rows[0];
  if (!previa) throw new Error('la clave chocó y la compra ya no está');
  if (previa.huella !== huella) {
    throw new ErrorHttp({
      status: 422,
      tipo: 'clave-reutilizada',
      titulo: 'La clave ya se usó con otro cuerpo',
      detalle: 'Una clave de idempotencia solo vale para una petición',
    });
  }
  const { huella: _huella, ...compra } = previa;
  return { compra, repetida: true };
}

// Toda consulta por identificador lleva también el dueño: ahí se evita el BOLA.
export async function buscarCompra(id: string, usuarioId: string) {
  const { rows } = await pool.query<Compra>(
    `SELECT ${COLUMNAS_COMPRA} FROM compras WHERE id = $1 AND usuario_id = $2`,
    [id, usuarioId],
  );
  return rows[0];
}

export async function listarCompras(usuarioId: string): Promise<Compra[]> {
  const { rows } = await pool.query<Compra>(
    `SELECT ${COLUMNAS_COMPRA} FROM compras WHERE usuario_id = $1 ORDER BY creada_en DESC, id DESC LIMIT 100`,
    [usuarioId],
  );
  return rows;
}

export async function cambiarEmailDeCompra(id: string, usuarioId: string, email: string): Promise<Compra | undefined> {
  const { rows } = await pool.query<Compra>(
    `UPDATE compras SET email = $3 WHERE id = $1 AND usuario_id = $2 RETURNING ${COLUMNAS_COMPRA}`,
    [id, usuarioId, email],
  );
  return rows[0];
}

// Cancelar devuelve las entradas al evento, en la misma transacción.
export async function cancelarCompra(id: string, usuarioId: string): Promise<boolean> {
  return enTransaccion(async (c) => {
    const { rows } = await c.query<{ eventoId: number; cantidad: number }>(
      'DELETE FROM compras WHERE id = $1 AND usuario_id = $2 RETURNING evento_id AS "eventoId", cantidad',
      [id, usuarioId],
    );
    if (!rows[0]) return false;
    await c.query(SUMAR_VENDIDAS, [rows[0].eventoId, -rows[0].cantidad]);
    return true;
  });
}
