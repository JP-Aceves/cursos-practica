import { Cabecera } from './componentes/Cabecera.tsx';
import { ListaLibros } from './componentes/ListaLibros.tsx';
import { LIBROS } from './datos.ts';

export default function App() {
  const leidos = LIBROS.filter((l) => l.estado === 'leido').length;

  function elegir(id: string) {
    console.log('Libro elegido:', id);
  }

  return (
    <main>
      <Cabecera total={LIBROS.length} leidos={leidos} />
      <ListaLibros libros={LIBROS} onElegir={elegir} />
    </main>
  );
}
