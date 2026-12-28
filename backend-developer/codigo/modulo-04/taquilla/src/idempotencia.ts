import { ErrorHttp } from './errores.ts';

// La clave la guarda PostgreSQL con la compra (UNIQUE en compras.clave); aquí solo se comprueba su forma.
export function leerClave(valor: string | undefined): string {
  const clave = valor?.trim().replace(/^"(.*)"$/, '$1');
  if (!clave) {
    throw new ErrorHttp({ status: 400, tipo: 'falta-idempotency-key', titulo: 'Falta la cabecera Idempotency-Key', detalle: 'POST /compras exige una clave única por intento de compra' });
  }
  if (clave.length < 8 || clave.length > 255) {
    throw new ErrorHttp({ status: 400, tipo: 'idempotency-key-no-valida', titulo: 'La clave de idempotencia no es válida', detalle: 'Debe tener entre 8 y 255 caracteres' });
  }
  return clave;
}
