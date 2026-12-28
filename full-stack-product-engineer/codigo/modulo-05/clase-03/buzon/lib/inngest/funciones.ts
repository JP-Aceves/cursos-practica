import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../shared/database.types.ts';
import type { Clasificador } from '../clasificacion/reglas.ts';
import { guardarClasificacion, leerParaClasificar } from '../clasificacion/pasos.ts';
import { inngest, sugerenciaCreada } from './eventos.ts';

type Dependencias = { admin: () => SupabaseClient<Database>; clasificar: Clasificador };

// Cada `step.run` guarda su resultado: si el paso 3 falla, el 1 y el 2 no se repiten.
// Lo que va fuera de un paso (leer la base, llamar a un modelo) puede ejecutarse otra vez.
export function crearClasificarSugerencia({ admin, clasificar }: Dependencias) {
  return inngest.createFunction(
    { id: 'clasificar-sugerencia', triggers: [sugerenciaCreada], retries: 4 },
    async ({ event, step }) => {
      const { sugerenciaId } = event.data;

      const lectura = await step.run('leer', () => leerParaClasificar(admin(), sugerenciaId));
      if (lectura === null) return { estado: 'no-existe' };
      if (!lectura.permitido) return { estado: 'sin-plan' };

      const clasificacion = await step.run('clasificar', () => clasificar(lectura.titulo));
      await step.run('guardar', () => guardarClasificacion(admin(), sugerenciaId, clasificacion));
      return { estado: 'clasificada', categoria: clasificacion.categoria };
    },
  );
}
