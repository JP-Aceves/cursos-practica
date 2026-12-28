import { useReducer } from 'react';
import { LIBROS } from '../datos.ts';
import { librosReducer } from '../estado/librosReducer.ts';

export function ListaConReducer() {
  const [libros, dispatch] = useReducer(librosReducer, LIBROS);
  return (
    <div>
      <p>{libros.map((l) => `${l.titulo}${l.favorito ? '*' : ''}`).join(', ')}</p>
      <button onClick={() => dispatch({ tipo: 'alternar-favorito', id: 'l2' })}>Favorito en Rayuela</button>
      <button onClick={() => dispatch({ tipo: 'borrar', id: 'l1' })}>Borrar Walden</button>
    </div>
  );
}
