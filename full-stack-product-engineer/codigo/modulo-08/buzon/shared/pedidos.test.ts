import { describe, expect, it } from 'vitest';
import { resumirPorCliente, type Pedido } from './pedidos.ts';

const pedidos: Pedido[] = [
  { id: 'p1', cliente: 'Lucía', importeCentimos: 1250 },
  { id: 'p2', cliente: 'Marcos', importeCentimos: 3000 },
  { id: 'p3', cliente: 'Lucía', importeCentimos: 2005 },
];

describe('resumirPorCliente', () => {
  it('agrupa, suma en céntimos y ordena por total', () => {
    const resumen = resumirPorCliente(pedidos);
    expect(resumen.map((r) => [r.cliente, r.pedidos, r.totalCentimos])).toEqual([
      ['Lucía', 2, 3255],
      ['Marcos', 1, 3000],
    ]);
  });

  it('no muta la entrada', () => {
    const antes = structuredClone(pedidos);
    resumirPorCliente(pedidos);
    expect(pedidos).toEqual(antes);
  });

  it('formatea el total con Intl', () => {
    const lucia = resumirPorCliente(pedidos)[0];
    expect(lucia?.total.replace(/ /g, ' ')).toBe('32,55 €');
  });
});
