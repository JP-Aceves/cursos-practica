import { APICallError } from 'ai';
import { NonRetriableError } from 'inngest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../shared/database.types.ts';
import type { Clasificador } from '../clasificacion/reglas.ts';
import { anotarUso, guardarClasificacion, leerParaClasificar, usosDeHoy } from '../clasificacion/pasos.ts';
import { inngest, sugerenciaCreada } from './eventos.ts';

type Dependencias = {
  admin: () => SupabaseClient<Database>;
  clasificar: Clasificador;
  // Llamadas al modelo por equipo y día: pasado el tope, la función no llama.
  topeDiario: number;
};

// Cada `step.run` guarda su resultado: si el paso 3 falla, el 1 y el 2 no se repiten.
// Lo que va fuera de un paso (leer la base, llamar a un modelo) puede ejecutarse otra vez.
export function crearClasificarSugerencia({ admin, clasificar, topeDiario }: Dependencias) {
  return inngest.createFunction(
    { id: 'clasificar-sugerencia', triggers: [sugerenciaCreada], retries: 4 },
    async ({ event, step, runId }) => {
      const { sugerenciaId } = event.data;

      const lectura = await step.run('leer', () => leerParaClasificar(admin(), sugerenciaId));
      if (lectura === null) return { estado: 'no-existe' };
      if (!lectura.permitido) return { estado: 'sin-plan' };

      const usadas = await step.run('contar-usos', () => usosDeHoy(admin(), lectura.equipoId));
      if (usadas >= topeDiario) return { estado: 'tope-diario' };

      const respuesta = await step.run('clasificar', async () => {
        try {
          return await clasificar(lectura.titulo);
        } catch (error) {
          // Una petición que el proveedor rechaza por mal hecha no mejora al repetirla.
          if (APICallError.isInstance(error) && error.isRetryable === false) {
            throw new NonRetriableError(error.message, { cause: error });
          }
          throw error;
        }
      });

      await step.run('guardar', async () => {
        await guardarClasificacion(admin(), sugerenciaId, respuesta.clasificacion);
        await anotarUso(admin(), { equipoId: lectura.equipoId, sugerenciaId, ejecucion: runId, tokens: respuesta.tokens });
      });
      return { estado: 'clasificada', categoria: respuesta.clasificacion.categoria };
    },
  );
}
