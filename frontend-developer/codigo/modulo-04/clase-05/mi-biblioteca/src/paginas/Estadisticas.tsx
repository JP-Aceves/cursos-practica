import { Link } from 'react-router';
import { useLibros } from '../api/useLibros.ts';

export default function Estadisticas() {
  const todos = useLibros('todos');
  if (todos.isPending) return <p>Cargando…</p>;
  if (todos.isError) return <p>No se han podido cargar los libros.</p>;

  const paginas = todos.data.reduce((suma, l) => suma + l.paginas, 0);
  const leidas = todos.data.filter((l) => l.estado === 'leido').reduce((suma, l) => suma + l.paginas, 0);

  return (
    <section>
      <Link to="/">Volver</Link>
      <h1>Estadísticas</h1>
      <p>{todos.data.length} libros</p>
      <p>
        {leidas} de {paginas} páginas leídas
      </p>
    </section>
  );
}
