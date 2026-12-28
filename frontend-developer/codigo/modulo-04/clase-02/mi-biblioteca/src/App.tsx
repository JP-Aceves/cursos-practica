import { useState } from 'react';
import { Cabecera } from './componentes/Cabecera.tsx';
import { FiltroEstado } from './componentes/FiltroEstado.tsx';
import { FormularioLibro } from './componentes/FormularioLibro.tsx';
import { ListaLibros } from './componentes/ListaLibros.tsx';
import { ContextoCompacto } from './compacto.ts';
import { LIBROS } from './datos.ts';
import type { Filtro, Libro } from './tipos.ts';

export default function App() {
  const [libros, setLibros] = useState<Libro[]>(LIBROS);
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [compacto, setCompacto] = useState(false);

  // Derivados: se calculan en cada render, no se guardan.
  const visibles = filtro === 'todos' ? libros : libros.filter((l) => l.estado === filtro);
  const leidos = libros.filter((l) => l.estado === 'leido').length;

  function anadir(titulo: string, autor: string) {
    const nuevo: Libro = {
      id: crypto.randomUUID(),
      titulo,
      autor,
      estado: 'por-leer',
      paginas: 100,
      favorito: false,
    };
    setLibros((prev) => [...prev, nuevo]);
  }

  function alternarFavorito(id: string) {
    setLibros((prev) => prev.map((l) => (l.id === id ? { ...l, favorito: !l.favorito } : l)));
  }

  function borrar(id: string) {
    setLibros((prev) => prev.filter((l) => l.id !== id));
  }

  return (
    <main>
      <Cabecera total={libros.length} leidos={leidos} />
      <FormularioLibro onAnadir={anadir} />
      <FiltroEstado filtro={filtro} onCambiar={setFiltro} />
      <label>
        <input type="checkbox" checked={compacto} onChange={(e) => setCompacto(e.target.checked)} />
        Vista compacta
      </label>
      <ContextoCompacto value={compacto}>
        <ListaLibros libros={visibles} onAlternarFavorito={alternarFavorito} onBorrar={borrar} />
      </ContextoCompacto>
    </main>
  );
}
