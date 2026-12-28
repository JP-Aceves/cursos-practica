// 40001: no se pudo serializar; 40P01: interbloqueo. Las dos se arreglan repitiendo la transacción.
const REINTENTABLES = new Set(['40001', '40P01']);

function codigoPg(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const e = error as { code?: unknown; cause?: { code?: unknown } };
  const codigo = e.code ?? e.cause?.code; // según el cliente, el código está en el error o en su causa
  return typeof codigo === 'string' ? codigo : undefined;
}

export async function conReintento<T>(trabajo: () => Promise<T>, max = 3): Promise<T> {
  for (let intento = 1; ; intento++) {
    try {
      return await trabajo();
    } catch (error) {
      if (!REINTENTABLES.has(codigoPg(error) ?? '') || intento >= max) throw error;
      await new Promise((r) => setTimeout(r, 25 * 2 ** intento));
    }
  }
}
