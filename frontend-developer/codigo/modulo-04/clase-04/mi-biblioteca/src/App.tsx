import { useState } from 'react';
import { useAlternarFavorito, useBorrarLibro, useCrearLibro, useLibros } from './api/useLibros.ts';
import { Cabecera } from './componentes/Cabecera.tsx';
import { FiltroEstado } from './componentes/FiltroEstado.tsx';
import { FormularioLibro } from './componentes/FormularioLibro.tsx';
import { ListaLibros } from './componentes/ListaLibros.tsx';
import { useInterfaz } from './estado/interfaz.ts';
import { useEnLinea } from './hooks/useEnLinea.ts';
import { useTituloDocumento } from './hooks/useTituloDocumento.ts';
import type { Filtro } from './tipos.ts';

export default function App() {
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const todos = useLibros('todos');
  const lista = useLibros(filtro);
  const crear = useCrearLibro();
  const borrar = useBorrarLibro();
  const alternarFavorito = useAlternarFavorito();
  const compacto = useInterfaz((s) => s.compacto);
  const alternarCompacto = useInterfaz((s) => s.alternarCompacto);
  const enLinea = useEnLinea();

  const total = todos.data?.length ?? 0;
  const leidos = todos.data?.filter((l) => l.estado === 'leido').length ?? 0;
  useTituloDocumento(`Mi biblioteca (${leidos} de ${total} leídos)`);

  return (
    <main>
      {!enLinea && <p>Sin conexión.</p>}
      <Cabecera total={total} leidos={leidos} />
      <FormularioLibro
        enviando={crear.isPending}
        onAnadir={(titulo, autor) => crear.mutate({ titulo, autor })}
      />
      <FiltroEstado filtro={filtro} onCambiar={setFiltro} />
      <label>
        <input type="checkbox" checked={compacto} onChange={alternarCompacto} />
        Vista compacta
      </label>
      {lista.isPending && <p>Cargando…</p>}
      {lista.isError && <button onClick={() => void lista.refetch()}>Reintentar</button>}
      {lista.isSuccess && (
        <ListaLibros
          libros={lista.data}
          onAlternarFavorito={(libro) => alternarFavorito.mutate(libro)}
          onBorrar={(id) => borrar.mutate(id)}
        />
      )}
    </main>
  );
}
