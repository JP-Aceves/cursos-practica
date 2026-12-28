import { useEffect } from 'react';

export function useIntervaloIngenuo(alTick: () => void, ms: number) {
  useEffect(() => {
    console.log('arranca el intervalo ingenuo');
    const id = setInterval(alTick, ms);
    return () => clearInterval(id);
  }, [alTick, ms]);
}
