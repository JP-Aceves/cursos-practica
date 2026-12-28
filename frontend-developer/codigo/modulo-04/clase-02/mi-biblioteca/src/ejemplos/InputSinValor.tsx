import { useState } from 'react';

export function InputSinValor() {
  const [texto, setTexto] = useState<string>();
  return (
    <input
      aria-label="Título"
      value={texto}
      onChange={(e) => setTexto(e.target.value)}
    />
  );
}
