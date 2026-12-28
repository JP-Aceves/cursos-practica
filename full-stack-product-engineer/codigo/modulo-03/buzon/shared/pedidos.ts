import { formatearEuros, sumarCentimos } from './dinero.ts';

export type Pedido = {
  id: string;
  cliente: string;
  importeCentimos: number;
};

export type ResumenCliente = {
  cliente: string;
  pedidos: number;
  totalCentimos: number;
  total: string;
};

// Solución del ejercicio: agrupa por cliente, ordena por total y no toca la entrada.
export function resumirPorCliente(pedidos: readonly Pedido[]): ResumenCliente[] {
  const porCliente = Map.groupBy(pedidos, (pedido) => pedido.cliente);
  const resumen = [...porCliente].map(([cliente, suyos]) => {
    const totalCentimos = sumarCentimos(suyos.map((pedido) => pedido.importeCentimos));
    return {
      cliente,
      pedidos: suyos.length,
      totalCentimos,
      total: formatearEuros(totalCentimos),
    };
  });
  return resumen.toSorted(
    (a, b) => b.totalCentimos - a.totalCentimos || a.cliente.localeCompare(b.cliente, 'es'),
  );
}
