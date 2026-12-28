import { percentil } from './percentil';

export type Metrica = {
  nombre: 'TTFB' | 'FCP' | 'LCP' | 'CLS' | 'INP';
  valor: number;
  nota: string;
  tipo: string;
};

const nombres = ['TTFB', 'FCP', 'LCP', 'CLS', 'INP'];

export function esMetrica(dato: unknown): dato is Metrica {
  if (typeof dato !== 'object' || dato === null) return false;
  const m = dato as Record<string, unknown>;
  return (
    typeof m.nombre === 'string' && nombres.includes(m.nombre) &&
    typeof m.valor === 'number' && Number.isFinite(m.valor) &&
    typeof m.nota === 'string' && typeof m.tipo === 'string'
  );
}

// Memoria del proceso: sirve para la demo, no para producción (se pierde al reiniciar).
const global = globalThis as typeof globalThis & { __metricas?: Metrica[] };
const almacen = (global.__metricas ??= []);

export function guardar(m: Metrica) {
  almacen.push(m);
}

export function resumen() {
  const grupos = new Map<string, Metrica[]>();
  for (const m of almacen) {
    const clave = `${m.nombre}|${m.tipo}`;
    grupos.set(clave, [...(grupos.get(clave) ?? []), m]);
  }
  return [...grupos].map(([clave, filas]) => {
    const [nombre, tipo] = clave.split('|');
    return { nombre, tipo, visitas: filas.length, p75: percentil(filas.map((f) => f.valor), 0.75) };
  });
}
