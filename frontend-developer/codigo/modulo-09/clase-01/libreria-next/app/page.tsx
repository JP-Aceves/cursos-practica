import { Buscador } from './_componentes/buscador';
import { libros } from '@/lib/libros';

export default function Inicio() {
  return (
    <main>
      <h1>Librería Brote</h1>
      <p>Tres mil títulos de ejemplo para medir el rendimiento de una página.</p>
      <Buscador libros={libros} />
    </main>
  );
}
