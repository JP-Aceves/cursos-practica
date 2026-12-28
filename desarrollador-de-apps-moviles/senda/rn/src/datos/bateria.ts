import { useEffect, useState } from 'react';
import { leerBateria } from '../../modules/bateria';
import { comoHoras, minutos, type Ruta } from './ruta';

export function useBateria(): number | null {
  const [nivel, setNivel] = useState<number | null>(null);
  useEffect(() => { leerBateria().then(setNivel); }, []);
  return nivel;
}

/** Un aviso solo cuando hay motivo: ruta larga y poca batería. */
export const avisoDeBateria = (ruta: Ruta, nivel: number | null) =>
  nivel === null || nivel >= 40 || minutos(ruta) < 180
    ? null
    : `Te queda un ${nivel} % de batería para ${comoHoras(minutos(ruta))}`;
