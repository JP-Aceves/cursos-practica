import { useRef, useState } from 'react';

export function RefNoRepinta() {
  const pulsaciones = useRef(0);
  const [, setOtro] = useState(0);

  return (
    <div>
      <p>Ref: {pulsaciones.current}</p>
      <button onClick={() => { pulsaciones.current += 1; console.log('ref.current vale', pulsaciones.current); }}>
        Sumar al ref
      </button>
      <button onClick={() => setOtro((n) => n + 1)}>Repintar</button>
    </div>
  );
}
