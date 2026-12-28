import { useState } from 'react';
import { useIntervalo } from './useIntervalo.ts';
import { useIntervaloIngenuo } from './useIntervaloIngenuo.ts';

function usePasoYSegundos() {
  const [segundos, setSegundos] = useState(0);
  const [paso, setPaso] = useState(1);
  const sumar = () => setSegundos((s) => s + paso);
  return { segundos, paso, sumar, subirPaso: () => setPaso((p) => p + 1) };
}

export function IntervaloIngenuo() {
  const { segundos, paso, sumar, subirPaso } = usePasoYSegundos();
  useIntervaloIngenuo(sumar, 200);
  return (
    <div>
      <p>Segundos: {segundos}</p>
      <button onClick={subirPaso}>Paso {paso}</button>
    </div>
  );
}

export function Intervalo() {
  const { segundos, paso, sumar, subirPaso } = usePasoYSegundos();
  useIntervalo(sumar, 200);
  return (
    <div>
      <p>Segundos: {segundos}</p>
      <button onClick={subirPaso}>Paso {paso}</button>
    </div>
  );
}
