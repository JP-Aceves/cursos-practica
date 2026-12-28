import { useState } from 'react';

export function useContador(inicial = 0) {
  const [valor, setValor] = useState(inicial);
  return { valor, sumar: () => setValor((v) => v + 1) };
}
