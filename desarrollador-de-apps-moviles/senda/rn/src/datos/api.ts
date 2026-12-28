import type { Repositorio } from './repositorio';
import type { Dificultad, Ruta } from './ruta';

export class FalloDeRed extends Error {
  constructor(readonly motivo: 'sin-red' | 'servidor' | 'datos', readonly estado?: number) {
    super(motivo);
  }
}

const DIFICULTADES: Dificultad[] = ['facil', 'media', 'dura'];

/** TypeScript no comprueba nada al ejecutar. Esto, sí. */
function comoRuta(x: any): Ruta {
  const bien = typeof x?.id === 'number' && typeof x.nombre === 'string' && typeof x.km === 'number'
    && typeof x.desnivel === 'number' && DIFICULTADES.includes(x.dificultad);
  if (!bien) throw new FalloDeRed('datos');
  return { id: x.id, nombre: x.nombre, km: x.km, desnivel: x.desnivel, dificultad: x.dificultad, aviso: x.aviso ?? null };
}

async function pedir(url: string, ms = 10_000): Promise<any> {
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), ms);
  try {
    const r = await fetch(url, { signal: corte.signal }).catch(() => { throw new FalloDeRed('sin-red'); });
    if (!r.ok) throw new FalloDeRed('servidor', r.status);     // fetch no falla con un 500
    return await r.json().catch(() => { throw new FalloDeRed('datos'); });
  } finally {
    clearTimeout(reloj);
  }
}

export const conServidor = (base: string): Repositorio => ({
  async rutas() {
    const todas: Ruta[] = [];
    let despues: number | null = 0;
    while (despues !== null) {
      const pagina = await pedir(`${base}/rutas?despues=${despues}`);
      if (!Array.isArray(pagina?.rutas)) throw new FalloDeRed('datos');
      todas.push(...pagina.rutas.map(comoRuta));
      despues = pagina.siguiente ?? null;
    }
    return todas;
  },
});
