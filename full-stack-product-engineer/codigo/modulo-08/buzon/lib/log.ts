type Nivel = 'info' | 'warn' | 'error';

const SENSIBLE = /authorization|cookie|secret|token|password|apikey|api_key/i;

function ocultar(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(ocultar);
  if (valor !== null && typeof valor === 'object') {
    return Object.fromEntries(
      Object.entries(valor).map(([clave, v]) => [clave, SENSIBLE.test(clave) ? '[oculto]' : ocultar(v)]),
    );
  }
  return valor;
}

// Vercel decide el nivel por el canal (stdout o stderr), no por el campo `nivel`: solo `error`
// va a stderr. `console.warn` se contaría como error en una función sin streaming.
export function log(nivel: Nivel, evento: string, datos: Record<string, unknown> = {}): void {
  const linea = JSON.stringify({ nivel, evento, ts: new Date().toISOString(), ...(ocultar(datos) as object) });
  if (nivel === 'error') console.error(linea);
  else console.log(linea);
}
