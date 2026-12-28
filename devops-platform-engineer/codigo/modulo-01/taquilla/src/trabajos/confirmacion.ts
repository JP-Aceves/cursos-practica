import { UnrecoverableError } from 'bullmq';
import type { PoolClient } from 'pg';
import { pool } from '../db.ts';
import type { Correo, Transporte } from '../correo.ts';
import { enTransaccion } from '../transaccion.ts';

type Datos = { compraId: string };

const BUSCAR = `SELECT c.email, c.cantidad, c.total_centimos AS "totalCentimos", e.nombre
  FROM compras c JOIN eventos e ON e.id = c.evento_id WHERE c.id = $1`;

// Si la compra ya no existe, el error es permanente: esperar no la hará aparecer
async function prepararCorreo(compraId: string): Promise<Correo> {
  const { rows } = await pool.query(BUSCAR, [compraId]);
  const compra = rows[0];
  if (!compra) throw new UnrecoverableError('la compra ya no existe');
  const euros = (compra.totalCentimos / 100).toFixed(2);
  return {
    para: compra.email,
    asunto: `Entradas para ${compra.nombre}`,
    cuerpo: `${compra.cantidad} entrada(s). Total: ${euros} euros.`,
  };
}

// La clave única hace de marca: si la fila ya estaba, no se inserta y devuelve false
async function anotar(db: PoolClient, jobId: string, correo: Correo): Promise<boolean> {
  const { rowCount } = await db.query(
    `INSERT INTO correos_enviados (clave, destinatario, asunto, cuerpo)
     VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
    [jobId, correo.para, correo.asunto, correo.cuerpo],
  );
  return rowCount === 1;
}

// Consumidor idempotente: la fila y el envío van en la misma transacción.
// Si el transporte falla, enTransaccion hace ROLLBACK y el reintento vuelve a intentarlo.
export async function enviarConfirmacion(
  jobId: string, datos: Datos, transporte: Transporte,
): Promise<'enviado' | 'repetido'> {
  const correo = await prepararCorreo(datos.compraId);
  return enTransaccion(async (db) => {
    if (!(await anotar(db, jobId, correo))) return 'repetido';
    await transporte(correo);
    return 'enviado';
  });
}
