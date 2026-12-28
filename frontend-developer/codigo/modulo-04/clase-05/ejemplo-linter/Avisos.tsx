import { useEffect, useState } from 'react';

export function Avisos({ vistos, libros }: { vistos: number; libros: string[] }) {
  const [mensaje, setMensaje] = useState('');
  useEffect(() => {
    setMensaje(`Vistos: ${vistos}`);
  }, [vistos]);
  libros.push('nuevo');
  return <p>{mensaje} {Math.random()}</p>;
}
