'use client';

import { useState } from 'react';
import type { Libro } from '@/lib/libros';

export function Buscador({ libros }: { libros: Libro[] }) {
  const [texto, setTexto] = useState('');
  const visibles = libros.filter((l) => l.titulo.toLowerCase().includes(texto.toLowerCase()));
  return (
    <section>
      <input
        aria-label="Buscar un libro"
        placeholder="Buscar un libro"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />
      <p>{visibles.length} libros</p>
      <ul>
        {visibles.map((l) => (
          <li key={l.id}>
            {l.titulo} · {l.autor} · {(l.precioCentimos / 100).toFixed(2)} €
          </li>
        ))}
      </ul>
    </section>
  );
}
