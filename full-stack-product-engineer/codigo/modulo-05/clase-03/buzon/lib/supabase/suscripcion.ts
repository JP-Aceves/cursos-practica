import type { Tables } from '../../shared/database.types.ts';
import { Suscripcion } from '../../shared/plan.ts';

// La fila de `subscriptions` entra como texto y fechas opcionales: el esquema de shared/ la
// convierte en la unión que entiende `puedeUsar`. Si la fila es incoherente, falla aquí.
export function suscripcionDeFila(fila: Tables<'subscriptions'>): Suscripcion {
  const fecha = (valor: string | null) => (valor === null ? undefined : new Date(valor).toISOString());
  return Suscripcion.parse({
    estado: fila.estado,
    renuevaEl: fecha(fila.renueva_el),
    terminaEl: fecha(fila.termina_el),
    desde: fecha(fila.impago_desde),
  });
}
