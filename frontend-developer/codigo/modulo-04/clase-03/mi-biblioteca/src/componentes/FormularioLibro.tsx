import { useRef, useState, type FormEvent } from 'react';

type EstadoFormulario = 'editando' | 'error' | 'enviado';
type Props = { onAnadir: (titulo: string, autor: string) => void };

export function FormularioLibro({ onAnadir }: Props) {
  const [titulo, setTitulo] = useState('');
  const [autor, setAutor] = useState('');
  const [estado, setEstado] = useState<EstadoFormulario>('editando');
  const campoTitulo = useRef<HTMLInputElement>(null);

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (titulo.trim() === '' || autor.trim() === '') {
      setEstado('error');
      return;
    }
    onAnadir(titulo.trim(), autor.trim());
    setTitulo('');
    setAutor('');
    setEstado('enviado');
    campoTitulo.current?.focus();
  }

  return (
    <form onSubmit={enviar}>
      <label>
        Título
        <input
          ref={campoTitulo}
          value={titulo}
          onChange={(e) => {
            setTitulo(e.target.value);
            setEstado('editando');
          }}
        />
      </label>
      <label>
        Autor
        <input
          value={autor}
          onChange={(e) => {
            setAutor(e.target.value);
            setEstado('editando');
          }}
        />
      </label>
      <button>Añadir libro</button>
      {estado === 'error' && <p>Rellena el título y el autor.</p>}
      {estado === 'enviado' && <p>Libro añadido.</p>}
    </form>
  );
}
