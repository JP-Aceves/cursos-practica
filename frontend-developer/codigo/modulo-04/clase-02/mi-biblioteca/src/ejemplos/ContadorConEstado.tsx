import { useState } from 'react';

export function ContadorConEstado() {
  const [veces, setVeces] = useState(0);
  return <button onClick={() => setVeces(veces + 1)}>Pulsado {veces} veces</button>;
}
