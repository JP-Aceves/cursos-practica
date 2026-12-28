import { memo, useState } from 'react';

type Config = { orden: string };

const Hijo = memo(function Hijo({ config, onElegir }: { config: Config; onElegir: () => void }) {
  console.log('render de Hijo');
  return <button onClick={onElegir}>Orden: {config.orden}</button>;
});

export function CompiladorDemo() {
  const [n, setN] = useState(0);
  const config = { orden: 'titulo' };
  const onElegir = () => console.log('elegido');

  return (
    <div>
      <button onClick={() => setN(n + 1)}>Repintar el padre ({n})</button>
      <Hijo config={config} onElegir={onElegir} />
    </div>
  );
}
