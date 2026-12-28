import { createContext, useContext, useEffect, useState } from 'react';
import { RUTAS, type Ruta } from './ruta';

export interface Repositorio {
  rutas(): Promise<Ruta[]>;
}

export const deMuestra: Repositorio = { rutas: async () => RUTAS };

const Contexto = createContext<Repositorio>(deMuestra);
export const ProveedorRepositorio = Contexto.Provider;

export type Estado =
  | { tipo: 'cargando' }
  | { tipo: 'lista'; rutas: Ruta[] }
  | { tipo: 'fallo'; mensaje: string };

export function useRutas(): Estado {
  const repo = useContext(Contexto);
  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' });
  useEffect(() => {
    let viva = true;                       // la pantalla puede cerrarse antes
    repo.rutas().then(
      (rutas) => viva && setEstado({ tipo: 'lista', rutas }),
      () => viva && setEstado({ tipo: 'fallo', mensaje: 'No se han podido cargar las rutas' }),
    );
    return () => { viva = false; };
  }, [repo]);
  return estado;
}
