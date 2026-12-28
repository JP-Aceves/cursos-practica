import { requireOptionalNativeModule } from 'expo';

type Bateria = { nivel(): Promise<number> };

// null en la web, o si la app se compiló antes de escribir el módulo
const nativo = requireOptionalNativeModule<Bateria>('Bateria');

/** El tanto por ciento que queda, o null si el móvil no lo sabe decir. */
export async function leerBateria(): Promise<number | null> {
  try {
    return (await nativo?.nivel()) ?? null;
  } catch {
    return null;
  }
}
