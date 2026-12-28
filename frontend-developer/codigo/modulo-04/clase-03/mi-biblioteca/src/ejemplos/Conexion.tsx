import { useEffect } from 'react';

export function Conexion({ sala }: { sala: string }) {
  useEffect(() => {
    console.log('conecta a', sala);
    return () => console.log('desconecta de', sala);
  }, [sala]);

  return <p>Sala: {sala}</p>;
}
