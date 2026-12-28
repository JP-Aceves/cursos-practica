import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useBorrarLibro, useCambiarLibro, useLibro } from '../api/useLibros.ts';
import { SelectorEstado } from '../componentes/SelectorEstado.tsx';
import type { Libro } from '../tipos.ts';

function EditarLibro({ libro }: { libro: Libro }) {
  const cambiar = useCambiarLibro();
  const [titulo, setTitulo] = useState(libro.titulo);
  const [autor, setAutor] = useState(libro.autor);
  const [error, setError] = useState('');

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (titulo.trim() === '' || autor.trim() === '') {
      setError('Rellena el título y el autor.');
      return;
    }
    setError('');
    cambiar.mutate({ id: libro.id, cambios: { titulo: titulo.trim(), autor: autor.trim() } });
  }

  return (
    <form onSubmit={guardar}>
      <label>
        Título
        <input value={titulo} onChange={(e) => setTitulo(e.target.value)} />
      </label>
      <label>
        Autor
        <input value={autor} onChange={(e) => setAutor(e.target.value)} />
      </label>
      <button disabled={cambiar.isPending}>Guardar</button>
      {error !== '' && <p>{error}</p>}
      {cambiar.isError && <p>No se ha podido guardar.</p>}
    </form>
  );
}

export default function Detalle() {
  const { id = '' } = useParams();
  const libro = useLibro(id);
  const borrar = useBorrarLibro();
  const navegar = useNavigate();

  if (libro.isPending) return <p>Cargando…</p>;
  if (libro.isError) return <p>No se ha encontrado el libro.</p>;

  return (
    <article>
      <Link to="/">Volver</Link>
      <h1>{libro.data.titulo}</h1>
      <p>
        {libro.data.autor} · {libro.data.paginas} páginas
      </p>
      <SelectorEstado libro={libro.data} />
      <EditarLibro key={libro.data.id} libro={libro.data} />
      <button onClick={() => borrar.mutate(id, { onSuccess: () => void navegar('/') })}>Borrar</button>
    </article>
  );
}
