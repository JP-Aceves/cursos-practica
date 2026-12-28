import { useState, useTransition, type ChangeEvent } from 'react';

function Lenta({ texto }: { texto: string }) {
  let suma = 0;
  for (let i = 0; i < 100_000; i++) suma += Math.sqrt(i);
  return <li>{texto} {suma > 0 ? '' : '-'}</li>;
}

export function Transicion({ conTransicion }: { conTransicion: boolean }) {
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState('');
  const [pendiente, empezar] = useTransition();

  function cambiar(e: ChangeEvent<HTMLInputElement>) {
    const valor = e.target.value;
    setTexto(valor);
    if (conTransicion) empezar(() => setFiltro(valor));
    else setFiltro(valor);
  }

  return (
    <div>
      <input aria-label="Filtro" value={texto} onChange={cambiar} />
      {pendiente && <p>Actualizando…</p>}
      <ul>
        {Array.from({ length: 300 }, (_, i) => (
          <Lenta key={i} texto={`${filtro} ${i}`} />
        ))}
      </ul>
    </div>
  );
}
