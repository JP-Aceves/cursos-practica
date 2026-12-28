import { useOptimistic, useState, useTransition } from 'react';
import { Link } from 'react-router';
import { useAlternarFavorito, useBorrarLibro, useCrearLibro, useLibros } from '../api/useLibros.ts';
import { Cabecera } from '../componentes/Cabecera.tsx';
import { FiltroEstado } from '../componentes/FiltroEstado.tsx';
import { FormularioLibro } from '../componentes/FormularioLibro.tsx';
import { ListaLibros } from '../componentes/ListaLibros.tsx';
import { SelectorOrden } from '../componentes/SelectorOrden.tsx';
import { useInterfaz } from '../estado/interfaz.ts';
import { useTituloDocumento } from '../hooks/useTituloDocumento.ts';
import type { Filtro, Orden } from '../tipos.ts';

export default function Inicio() {
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [orden, setOrden] = useState<Orden>('titulo');
  const [pendiente, empezar] = useTransition();
  const [ordenVisible, setOrdenVisible] = useOptimistic(orden);
  const todos = useLibros('todos');
  const lista = useLibros(filtro);
  const crear = useCrearLibro();
  const borrar = useBorrarLibro();
  const alternarFavorito = useAlternarFavorito();
  const compacto = useInterfaz((s) => s.compacto);
  const alternarCompacto = useInterfaz((s) => s.alternarCompacto);

  const total = todos.data?.length ?? 0;
  const leidos = todos.data?.filter((l) => l.estado === 'leido').length ?? 0;
  useTituloDocumento(`Mi biblioteca (${leidos} de ${total} leídos)`);

  function cambiarOrden(nuevo: Orden) {
    empezar(() => {
      setOrdenVisible(nuevo);
      setOrden(nuevo);
    });
  }

  const ordenados =
    orden === 'paginas'
      ? lista.data?.toSorted((a, b) => a.paginas - b.paginas)
      : lista.data?.toSorted((a, b) => a[orden].localeCompare(b[orden], 'es'));

  return (
    <>
      <Cabecera total={total} leidos={leidos} />
      <Link to="/estadisticas">Estadísticas</Link>
      <FormularioLibro
        enviando={crear.isPending}
        onAnadir={(titulo, autor) => crear.mutate({ titulo, autor })}
      />
      <FiltroEstado filtro={filtro} onCambiar={setFiltro} />
      <SelectorOrden orden={ordenVisible} onElegir={cambiarOrden} />
      <label>
        <input type="checkbox" checked={compacto} onChange={alternarCompacto} />
        Vista compacta
      </label>
      {lista.isPending && <p>Cargando…</p>}
      {lista.isError && <button onClick={() => void lista.refetch()}>Reintentar</button>}
      {ordenados && (
        <div aria-busy={pendiente}>
          <ListaLibros
            libros={ordenados}
            onAlternarFavorito={(libro) => alternarFavorito.mutate(libro)}
            onBorrar={(id) => borrar.mutate(id)}
          />
        </div>
      )}
    </>
  );
}
