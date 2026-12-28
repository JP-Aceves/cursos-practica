import { connection } from 'next/server';
import { libros } from '@/lib/libros';

export async function Catalogo() {
  await connection();
  await new Promise((r) => setTimeout(r, 1500)); // simula una consulta lenta
  return (
    <ul className="catalogo">
      {libros.slice(0, 6).map((l) => (
        <li key={l.id} className="ficha">
          {l.titulo} · {l.autor}
        </li>
      ))}
    </ul>
  );
}

export function CatalogoEsqueleto() {
  return (
    <ul className="catalogo" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <li key={i} className="ficha esqueleto" />
      ))}
    </ul>
  );
}

export function EsqueletoBajo() {
  return <p className="esqueleto-bajo">Cargando…</p>;
}
