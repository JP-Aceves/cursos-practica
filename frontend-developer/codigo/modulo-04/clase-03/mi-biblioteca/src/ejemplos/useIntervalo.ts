import { useEffect, useEffectEvent } from 'react';

export function useIntervalo(alTick: () => void, ms: number) {
  const tick = useEffectEvent(alTick);
  useEffect(() => {
    console.log('arranca el intervalo');
    const id = setInterval(() => tick(), ms);
    return () => clearInterval(id);
  }, [ms]);
}
