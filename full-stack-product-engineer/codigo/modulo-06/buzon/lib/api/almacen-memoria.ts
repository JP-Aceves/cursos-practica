import type { NuevaSugerencia } from '../../shared/sugerencias.ts';
import { SugerenciaPublica } from '../../shared/api.ts';
import { huella } from './claves.ts';
import type { AlmacenApi, FilaClave } from './almacen.ts';
import type { Posicion } from './cursor.ts';

type Fila = SugerenciaPublica & { equipoId: string };

function aPublica(fila: Fila): SugerenciaPublica {
  return SugerenciaPublica.parse({ ...fila, equipoId: undefined });
}

// Para los tests sin base: mismas reglas que la implementación con Supabase.
export function almacenApiMemoria(inicial: { claves?: Array<FilaClave & { prefijo: string }> } = {}) {
  const claves = [...(inicial.claves ?? [])];
  const filas: Fila[] = [];
  const usos: string[] = [];

  const almacen: AlmacenApi = {
    async buscarClave(prefijo) {
      return claves.find((fila) => fila.prefijo === prefijo) ?? null;
    },
    async marcarUso(claveId) {
      usos.push(claveId);
    },
    async listar(equipoId, { limit, despuesDe }) {
      const orden = filas
        .filter((fila) => fila.equipoId === equipoId)
        .toSorted((a, b) => b.creada.localeCompare(a.creada) || b.id.localeCompare(a.id));
      const resto =
        despuesDe === null
          ? orden
          : orden.filter(
              (fila) => fila.creada < despuesDe.creada || (fila.creada === despuesDe.creada && fila.id < despuesDe.id),
            );
      const items = resto.slice(0, limit).map(aPublica);
      const ultimo = items.at(-1);
      const siguiente: Posicion | null =
        resto.length > limit && ultimo ? { creada: ultimo.creada, id: ultimo.id } : null;
      return { items, siguiente };
    },
    async obtener(equipoId, id) {
      const fila = filas.find((candidata) => candidata.equipoId === equipoId && candidata.id === id);
      return fila ? aPublica(fila) : null;
    },
    async crear(equipoId, datos: NuevaSugerencia) {
      const repetida = filas.some(
        (fila) => fila.equipoId === equipoId && fila.titulo.toLowerCase() === datos.titulo.toLowerCase(),
      );
      if (repetida) return 'duplicada';
      const nueva = {
        id: crypto.randomUUID(),
        titulo: datos.titulo,
        etiquetas: datos.etiquetas,
        estado: 'nueva' as const,
        votos: 0,
        creada: new Date().toISOString(),
        origen: 'api' as const,
        clasificacion: null,
        equipoId,
      };
      filas.push(nueva);
      return aPublica(nueva);
    },
  };

  return { almacen, filas, claves, usos };
}

export function filaDeClave(equipoId: string, prefijo: string, secreto: string, revocada = false) {
  return { id: crypto.randomUUID(), equipoId, prefijo, hash: huella(secreto), revocada };
}
