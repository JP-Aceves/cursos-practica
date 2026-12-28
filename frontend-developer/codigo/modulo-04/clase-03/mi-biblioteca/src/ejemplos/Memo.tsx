import { memo, useCallback, useState } from 'react';

const Hijo = memo(function Hijo({ onElegir }: { onElegir: () => void }) {
  console.log('render de Hijo');
  return <button onClick={onElegir}>Elegir</button>;
});

export function Memo({ conUseCallback }: { conUseCallback: boolean }) {
  const [n, setN] = useState(0);
  const sinMemo = () => console.log('elegido');
  const conMemo = useCallback(() => console.log('elegido'), []);

  return (
    <div>
      <button onClick={() => setN(n + 1)}>Repintar el padre ({n})</button>
      <Hijo onElegir={conUseCallback ? conMemo : sinMemo} />
    </div>
  );
}
