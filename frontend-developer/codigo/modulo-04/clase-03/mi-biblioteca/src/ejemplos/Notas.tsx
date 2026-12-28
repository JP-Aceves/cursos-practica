import { useState } from 'react';

type Nota = { id: string; texto: string };

const INICIAL: Nota[] = [
  { id: 'n1', texto: 'Walden' },
  { id: 'n2', texto: 'Rayuela' },
  { id: 'n3', texto: 'El Aleph' },
];

export function Notas({ conIndice }: { conIndice: boolean }) {
  const [notas, setNotas] = useState(INICIAL);

  return (
    <ul>
      {notas.map((nota, indice) => (
        <li key={conIndice ? indice : nota.id}>
          {nota.texto}: <input aria-label={`Comentario de ${nota.texto}`} />
          <button onClick={() => setNotas(notas.filter((n) => n.id !== nota.id))}>
            Borrar {nota.texto}
          </button>
        </li>
      ))}
    </ul>
  );
}
