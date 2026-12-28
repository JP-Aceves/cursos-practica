import { useEffect, useState } from 'react';
import type { EstadoLectura, Libro } from '../tipos.ts';

const API = 'http://localhost:3000';
type Modo = 'ingenuo' | 'bandera' | 'abort';
const FILTROS: EstadoLectura[] = ['por-leer', 'leyendo', 'leido'];

export function Carrera({ modo }: { modo: Modo }) {
  const [filtro, setFiltro] = useState<EstadoLectura>('por-leer');
  const [libros, setLibros] = useState<Libro[]>([]);

  useEffect(() => {
    let ignorar = false;
    const control = new AbortController();
    const opciones = modo === 'abort' ? { signal: control.signal } : {};

    fetch(`${API}/libros?estado=${filtro}`, opciones)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<Libro[]>;
      })
      .then((datos) => {
        if (modo === 'bandera' && ignorar) return;
        setLibros(datos);
      })
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        console.error(e);
      });

    return () => {
      ignorar = true;
      if (modo === 'abort') control.abort();
    };
  }, [filtro, modo]);

  return (
    <div>
      {FILTROS.map((f) => (
        <button key={f} aria-pressed={f === filtro} onClick={() => setFiltro(f)}>{f}</button>
      ))}
      <p>Filtro: {filtro}</p>
      <ul>{libros.map((l) => <li key={l.id}>{l.titulo} ({l.estado})</li>)}</ul>
    </div>
  );
}
