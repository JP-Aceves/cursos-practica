// Se reintenta la transacción entera, nunca la sentencia que falló.
// 40001 es serialización; 40P01, interbloqueo.
export const REINTENTABLES = new Set(['40001', '40P01']);

export async function conReintento<T>(fn: () => Promise<T>, max = 5): Promise<T> {
  for (let intento = 1; ; intento++) {
    try {
      return await fn();
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (!code || !REINTENTABLES.has(code) || intento >= max) throw err;
      // Espera creciente y con azar: así los que chocaron no vuelven a chocar a la vez.
      const espera = 2 ** intento * 10 * (0.5 + Math.random());
      await new Promise((r) => setTimeout(r, espera));
    }
  }
}
